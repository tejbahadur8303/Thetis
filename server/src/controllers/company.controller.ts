import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Application } from '../models/Application';
import { Company } from '../models/Company';
import { AppError } from '../utils/errors';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listCompanies(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { search, isFavorite } = req.query as { search?: string; isFavorite?: string };

    const filter: Record<string, unknown> = { userId: new mongoose.Types.ObjectId(userId) };
    if (isFavorite === 'true') filter.isFavorite = true;
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { industry: regex }, { location: regex }, { notes: regex }];
    }

    const companies = await Company.find(filter).sort({ isFavorite: -1, name: 1 }).lean();

    const appCounts = await Application.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $match: { userId: new mongoose.Types.ObjectId(userId), companyId: { $ne: null } } },
      { $group: { _id: '$companyId', count: { $sum: 1 } } },
    ]);

    const countMap = new Map(appCounts.map((c) => [String(c._id), c.count]));
    const enriched = companies.map((c) => ({
      ...c,
      applicationCount: countMap.get(String(c._id)) || 0,
    }));

    res.json({ success: true, data: { items: enriched } });
  } catch (err) {
    next(err);
  }
}

export async function getCompanyById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const company = await Company.findOne({ _id: req.params.id, userId }).lean();
    if (!company) {
      throw new AppError(404, 'Company not found', 'COMPANY_NOT_FOUND');
    }

    const applications = await Application.find({
      userId,
      $or: [
        { companyId: company._id },
        { companyName: new RegExp(`^${escapeRegex(company.name)}$`, 'i') },
      ],
    })
      .sort({ appliedAt: -1, createdAt: -1 })
      .lean();

    res.json({
      success: true,
      data: {
        company,
        applications,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createCompany(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const normalizedName = req.body.name.trim().toLowerCase();

    const existing = await Company.findOne({ userId, normalizedName });
    if (existing) {
      throw new AppError(409, `${existing.name} is already in your company directory`, 'DUPLICATE_COMPANY');
    }

    const company = await Company.create({
      ...req.body,
      userId,
      normalizedName,
    });

    res.status(201).json({ success: true, data: { company } });
  } catch (err) {
    next(err);
  }
}

export async function updateCompany(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const company = await Company.findOne({ _id: req.params.id, userId });
    if (!company) {
      throw new AppError(404, 'Company not found', 'COMPANY_NOT_FOUND');
    }

    if (req.body.name) {
      const nextNorm = req.body.name.trim().toLowerCase();
      const conflict = await Company.findOne({
        userId,
        normalizedName: nextNorm,
        _id: { $ne: company._id },
      });
      if (conflict) {
        throw new AppError(409, `${conflict.name} already exists in your directory`, 'DUPLICATE_COMPANY');
      }
      company.normalizedName = nextNorm;
    }

    Object.assign(company, req.body);
    await company.save();

    res.json({ success: true, data: { company } });
  } catch (err) {
    next(err);
  }
}

export async function deleteCompany(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const company = await Company.findOneAndDelete({ _id: req.params.id, userId });
    if (!company) {
      throw new AppError(404, 'Company not found', 'COMPANY_NOT_FOUND');
    }

    await Application.updateMany({ userId, companyId: company._id }, { $set: { companyId: null } });

    res.json({ success: true, data: { deletedId: String(company._id) } });
  } catch (err) {
    next(err);
  }
}
