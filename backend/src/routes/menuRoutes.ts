import { Router } from 'express';
import { MenuItem, Stall, OrderItem } from '../models';
import sequelize from '../config/database';

import { authenticate } from '../middlewares/authenticate';
import AppError from '../errors/AppError';
import { writeAuditLog } from '../utils/auditLog';

const router = Router();

function positiveId(value: unknown, label = 'ID'): number {
    const id = Number(value);

    if (!Number.isInteger(id) || id <= 0) {
        throw new AppError(`${label} tidak valid`, 400);
    }

    return id;
}

function validateMenuInput(
    body: Record<string, unknown>,
    partial = false
): void {
    if (!partial || body.name !== undefined) {
        if (
            typeof body.name !== 'string' ||
            body.name.trim().length < 1 ||
            body.name.trim().length > 100
        ) {
            throw new AppError(
                'Nama menu wajib diisi dan maksimal 100 karakter',
                400
            );
        }
    }

    if (!partial || body.price !== undefined) {
        const price = Number(body.price);

        if (
            body.price === '' ||
            body.price === null ||
            !Number.isInteger(price) ||
            price < 0 ||
            price > 2147483647
        ) {
            throw new AppError(
                'Harga harus berupa bilangan bulat nol atau lebih',
                400
            );
        }
    }

    if (
        body.is_available !== undefined &&
        typeof body.is_available !== 'boolean'
    ) {
        throw new AppError(
            'is_available harus berupa boolean',
            400
        );
    }

    if (
        partial &&
        body.name === undefined &&
        body.price === undefined &&
        body.is_available === undefined
    ) {
        throw new AppError(
            'Minimal satu field harus diisi',
            400
        );
    }
}

function ensureStallAccess(
    stall: Stall,
    userId: number,
    role: string
): void {
    if (
        role === 'admin' ||
        Number(stall.owner_id) === userId
    ) {
        return;
    }

    throw new AppError(
        'Tidak memiliki izin untuk mengubah menu kantin ini',
        403
    );
}

// GET /api/stalls/:stallId/menu
// Publik.
router.get(
    '/stalls/:stallId/menu',
    async (req, res, next) => {
        try {
            const stallId = positiveId(
                req.params.stallId,
                'ID kantin'
            );

            const stall = await Stall.findByPk(stallId);

            if (!stall) {
                throw new AppError(
                    'Kantin tidak ditemukan',
                    404
                );
            }

            const menus = await MenuItem.findAll({
                where: { stall_id: stallId },
                include: [
                    {
                        model: Stall,
                        as: 'stall',
                        attributes: [
                            'id',
                            'name',
                            'category',
                            'location'
                        ]
                    }
                ],
                order: [['id', 'ASC']]
            });

            res.status(200).json({
                success: true,
                data: menus
            });
        } catch (error) {
            next(error);
        }
    }
);

// POST /api/stalls/:stallId/menu
// Admin atau Owner kantin terkait.
router.post(
    '/stalls/:stallId/menu',
    authenticate,
    async (req, res, next) => {
        try {
            const stallId = positiveId(
                req.params.stallId,
                'ID kantin'
            );

            validateMenuInput(req.body ?? {});

            const result = await sequelize.transaction(
                async (transaction) => {
                    const stall = await Stall.findByPk(
                        stallId,
                        { transaction }
                    );

                    if (!stall) {
                        throw new AppError(
                            'Kantin tidak ditemukan',
                            404
                        );
                    }

                    ensureStallAccess(
                        stall,
                        req.user!.id,
                        req.user!.role
                    );

                    const menu = await MenuItem.create(
                        {
                            stall_id: stallId,
                            name: (req.body.name as string).trim(),
                            price: Number(req.body.price),
                            is_available:
                                req.body.is_available ?? true
                        },
                        { transaction }
                    );

                    await writeAuditLog(
                        {
                            user_id: req.user!.id,
                            action: 'CREATE_MENU',
                            target_table: 'MENU_ITEMS',
                            target_id: menu.id,
                            metadata: {
                                stall_id: stallId,
                                name: menu.name,
                                price: menu.price
                            }
                        },
                        transaction
                    );

                    return menu;
                }
            );

            res.status(201).json({
                success: true,
                message: 'Menu berhasil dibuat',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
);

// PUT /api/menu/:id
router.put(
    '/menu/:id',
    authenticate,
    async (req, res, next) => {
        try {
            const menuId = positiveId(
                req.params.id,
                'ID menu'
            );

            validateMenuInput(req.body ?? {}, true);

            const result = await sequelize.transaction(
                async (transaction) => {
                    const menu = await MenuItem.findByPk(
                        menuId,
                        { transaction }
                    );

                    if (!menu) {
                        throw new AppError(
                            'Menu tidak ditemukan',
                            404
                        );
                    }

                    const stall = await Stall.findByPk(
                        Number(menu.stall_id),
                        { transaction }
                    );

                    if (!stall) {
                        throw new AppError(
                            'Kantin terkait tidak ditemukan',
                            404
                        );
                    }

                    ensureStallAccess(
                        stall,
                        req.user!.id,
                        req.user!.role
                    );

                    const before = {
                        name: menu.name,
                        price: menu.price,
                        is_available: menu.is_available
                    };

                    if (req.body.name !== undefined) {
                        menu.name = (req.body.name as string).trim();
                    }

                    if (req.body.price !== undefined) {
                        menu.price = Number(req.body.price);
                    }

                    if (req.body.is_available !== undefined) {
                        menu.is_available = req.body.is_available;
                    }

                    await menu.save({ transaction });

                    await writeAuditLog(
                        {
                            user_id: req.user!.id,
                            action: 'UPDATE_MENU',
                            target_table: 'MENU_ITEMS',
                            target_id: menu.id,
                            metadata: {
                                stall_id: stall.id,
                                before,
                                after: {
                                    name: menu.name,
                                    price: menu.price,
                                    is_available: menu.is_available
                                }
                            }
                        },
                        transaction
                    );

                    return menu;
                }
            );

            res.status(200).json({
                success: true,
                message: 'Menu berhasil diperbarui',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
);

// DELETE /api/menu/:id
router.delete(
    '/menu/:id',
    authenticate,
    async (req, res, next) => {
        try {
            const menuId = positiveId(
                req.params.id,
                'ID menu'
            );

            await sequelize.transaction(
                async (transaction) => {
                    const menu = await MenuItem.findByPk(
                        menuId,
                        { transaction }
                    );

                    if (!menu) {
                        throw new AppError(
                            'Menu tidak ditemukan',
                            404
                        );
                    }

                    const stall = await Stall.findByPk(
                        Number(menu.stall_id),
                        { transaction }
                    );

                    if (!stall) {
                        throw new AppError(
                            'Kantin terkait tidak ditemukan',
                            404
                        );
                    }

                    ensureStallAccess(
                        stall,
                        req.user!.id,
                        req.user!.role
                    );

                    // Pertahankan snapshot pesanan.
                    await OrderItem.update(
                        { menu_id: null },
                        {
                            where: { menu_id: menuId },
                            transaction
                        }
                    );

                    await menu.destroy({ transaction });

                    await writeAuditLog(
                        {
                            user_id: req.user!.id,
                            action: 'DELETE_MENU',
                            target_table: 'MENU_ITEMS',
                            target_id: menuId,
                            metadata: {
                                stall_id: stall.id,
                                name: menu.name,
                                price: menu.price
                            }
                        },
                        transaction
                    );
                }
            );

            res.status(200).json({
                success: true,
                message: 'Menu berhasil dihapus'
            });
        } catch (error) {
            next(error);
        }
    }
);

export default router;