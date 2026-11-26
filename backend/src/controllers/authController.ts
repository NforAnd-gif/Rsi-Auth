import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';

import User from '../models/User';
import AppError from '../errors/AppError';

import type {
    RegisterInput,
    LoginInput
} from '../schemas/authSchema';

import {
    writeAuditLogBestEffort
} from '../utils/auditLog';

function createToken(user: User): string {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new AppError(
            'Konfigurasi JWT_SECRET belum tersedia',
            500
        );
    }

    const expiresIn = (
        process.env.JWT_EXPIRES_IN || '1d'
    ) as SignOptions['expiresIn'];

    return jwt.sign(
        {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        },
        secret,
        { expiresIn }
    );
}

function publicUser(user: User) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: user.created_at
    };
}

function getAuditMetadata(
    req: Request,
    role: string,
    result: 'success' | 'failure'
) {
    return {
        role,
        ip_address: req.ip || null,
        user_agent: req.get('user-agent') || null,
        result
    };
}

export async function register(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const {
            name,
            email,
            password
        } = req.body as RegisterInput;

        const existingUser = await User.findOne({
            where: { email }
        });

        if (existingUser) {
            throw new AppError('Email sudah terdaftar', 409);
        }

        const passwordHash = await bcrypt.hash(password, 12);

        // Registrasi publik selalu menjadi customer.
        // Role admin/owner tidak boleh ditentukan dari body.
        const user = await User.create({
            name,
            email,
            password_hash: passwordHash,
            role: 'customer'
        });

        const token = createToken(user);

        res.status(201).json({
            status: 'success',
            message: 'Registrasi berhasil',
            data: {
                user: publicUser(user),
                token
            }
        });
    } catch (error) {
        next(error);
    }
}

export async function login(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const {
            email,
            password
        } = req.body as LoginInput;

        const user = await User.findOne({
            where: { email }
        });

        if (!user) {
            throw new AppError(
                'Email atau password salah',
                401
            );
        }

        const passwordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordValid) {
            await writeAuditLogBestEffort({
                user_id: user.id,
                action: 'LOGIN',
                target_table: 'USERS',
                target_id: user.id,
                metadata: getAuditMetadata(
                    req,
                    user.role,
                    'failure'
                )
            });

            throw new AppError(
                'Email atau password salah',
                401
            );
        }

        const token = createToken(user);

        await writeAuditLogBestEffort({
            user_id: user.id,
            action: 'LOGIN',
            target_table: 'USERS',
            target_id: user.id,
            metadata: getAuditMetadata(
                req,
                user.role,
                'success'
            )
        });

        res.status(200).json({
            status: 'success',
            message: 'Login berhasil',
            data: {
                user: publicUser(user),
                token
            }
        });
    } catch (error) {
        next(error);
    }
}


export async function logout(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        if (!req.user) {
            throw new AppError(
                'Autentikasi diperlukan',
                401
            );
        }

        await writeAuditLogBestEffort({
            user_id: req.user.id,
            action: 'LOGOUT',
            target_table: 'USERS',
            target_id: req.user.id,
            metadata: getAuditMetadata(
                req,
                req.user.role,
                'success'
            )
        });

        res.status(200).json({
            status: 'success',
            message: 'Logout berhasil'
        });
    } catch (error) {
        next(error);
    }
}

export async function me(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        if (!req.user) {
            throw new AppError(
                'Autentikasi diperlukan',
                401
            );
        }

        const user = await User.findByPk(req.user.id);

        if (!user) {
            throw new AppError(
                'Pengguna tidak ditemukan',
                401
            );
        }

        res.status(200).json({
            status: 'success',
            data: {
                user: publicUser(user)
            }
        });
    } catch (error) {
        next(error);
    }
}
