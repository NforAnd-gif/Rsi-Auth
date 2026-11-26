import type { Request, Response, NextFunction } from 'express';
import { Op, type Transaction } from 'sequelize';
import { randomUUID } from 'node:crypto';

import sequelize from '../config/database';

import {
    Order,
    OrderItem,
    MenuItem,
    Stall
} from '../models';

import AppError from '../errors/AppError';

import {
    writeAuditLog
} from '../utils/auditLog';

import type {
    CreateOrderInput,
    OrderStatus,
    UpdateOrderStatusInput
} from '../schemas/orderSchema';

interface OrderItemWithData {
    id: number;
    menu_id: number | null;
    stall_id: number | null;
    stall_name: string;
    menu_name: string;
    unit_price: number;
    quantity: number;
    subtotal: number;
}

interface OrderWithItems extends Order {
    items?: OrderItemWithData[];
}

function createOrderCode(): string {
    const date = new Date()
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, '');

    return `ORD-${date}-${randomUUID()
        .slice(0, 8)
        .toUpperCase()}`;
}

function serializeItem(item: OrderItemWithData) {
    return {
        id: Number(item.id),
        menuId: item.menu_id === null
            ? null
            : Number(item.menu_id),
        menuName: item.menu_name,
        stallId: item.stall_id === null
            ? null
            : Number(item.stall_id),
        stallName: item.stall_name,
        unitPrice: Number(item.unit_price),
        quantity: Number(item.quantity),
        subtotal: Number(item.subtotal)
    };
}

function serializeOrder(
    order: OrderWithItems,
    items: OrderItemWithData[]
) {
    return {
        id: Number(order.id),
        orderCode: order.order_code,
        customerId: Number(order.customer_id),
        customerName: order.customer_name,
        phone: order.phone,
        paymentMethod: order.payment_method,
        note: order.note,
        total: Number(order.total),
        status: order.status,
        createdAt: order.created_at,
        items: items.map(serializeItem)
    };
}

async function findOrderWithItems(
    id: number,
    transaction?: Transaction
): Promise<OrderWithItems | null> {
    return Order.findByPk(id, {
        include: [
            {
                model: OrderItem,
                as: 'items',
                required: false,
                order: [['id', 'ASC']]
            }
        ],
        transaction
    }) as Promise<OrderWithItems | null>;
}

/*
==================================================
POST /api/orders

Customer membuat pesanan.
Harga dan total dihitung oleh backend.
Audit dan pesanan berada dalam transaksi yang sama.
==================================================
*/
export async function createOrder(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const input = req.body as CreateOrderInput;
        const customerId = req.user!.id;

        const createdOrder = await sequelize.transaction(
            async (transaction) => {
                const menuIds = input.items.map(
                    (item) => item.menuId
                );

                const menus = await MenuItem.findAll({
                    where: {
                        id: {
                            [Op.in]: menuIds
                        }
                    },
                    include: [
                        {
                            model: Stall,
                            as: 'stall',
                            attributes: ['id', 'name'],
                            required: true
                        }
                    ],
                    transaction
                });

                const menuById = new Map(
                    menus.map((menu) => [
                        Number(menu.id),
                        menu
                    ])
                );

                const missingMenu = input.items.some(
                    (item) => !menuById.has(item.menuId)
                );

                if (missingMenu) {
                    throw new AppError(
                        'Ada menu yang tidak ditemukan',
                        404
                    );
                }

                const unavailableMenu = input.items.some(
                    (item) => {
                        const menu = menuById.get(item.menuId);
                        return !menu || !menu.is_available;
                    }
                );

                if (unavailableMenu) {
                    throw new AppError(
                        'Ada menu yang sedang tidak tersedia',
                        409
                    );
                }

                const lines = input.items.map((item) => {
                    const menu = menuById.get(item.menuId)!;
                    const stall = (
                        menu as MenuItem & {
                            stall: Stall;
                        }
                    ).stall;

                    const unitPrice = Number(menu.price);
                    const subtotal = unitPrice * item.quantity;

                    return {
                        menu_id: Number(menu.id),
                        stall_id: Number(stall.id),
                        stall_name: stall.name,
                        menu_name: menu.name,
                        unit_price: unitPrice,
                        quantity: item.quantity,
                        subtotal
                    };
                });

                const total = lines.reduce(
                    (sum, line) => sum + line.subtotal,
                    0
                );

                if (
                    !Number.isSafeInteger(total) ||
                    total > 2147483647
                ) {
                    throw new AppError(
                        'Total pesanan melebihi batas yang diizinkan',
                        400
                    );
                }

                const order = await Order.create(
                    {
                        order_code: createOrderCode(),
                        customer_id: customerId,
                        customer_name: input.customerName,
                        phone: input.phone,
                        payment_method: input.paymentMethod,
                        note: input.note || null,
                        total,
                        status: 'confirmed',
                        created_at: new Date(),
                        updated_at: null
                    },
                    { transaction }
                );

                const itemRows = await OrderItem.bulkCreate(
                    lines.map((line) => ({
                        order_id: order.id,
                        ...line
                    })),
                    { transaction }
                );

                await writeAuditLog(
                    {
                        user_id: customerId,
                        action: 'CREATE_ORDER',
                        target_table: 'ORDERS',
                        target_id: order.id,
                        metadata: {
                            orderCode: order.order_code,
                            total,
                            itemCount: itemRows.length,
                            status: order.status
                        }
                    },
                    transaction
                );

                return serializeOrder(
                    order as OrderWithItems,
                    itemRows as OrderItemWithData[]
                );
            }
        );

        res.status(201).json({
            status: 'success',
            message: 'Pesanan berhasil dibuat',
            data: createdOrder
        });
    } catch (error) {
        next(error);
    }
}

/*
==================================================
GET /api/orders

Admin melihat seluruh pesanan.
==================================================
*/
export async function getAllOrders(
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const orders = await Order.findAll({
            include: [
                {
                    model: OrderItem,
                    as: 'items',
                    required: false
                }
            ],
            order: [
                ['created_at', 'DESC'],
                ['id', 'DESC']
            ]
        }) as OrderWithItems[];

        const data = orders.map((order) => {
            const items = order.items ?? [];

            return {
                id: Number(order.id),
                orderCode: order.order_code,
                customerName: order.customer_name,
                phone: order.phone,
                paymentMethod: order.payment_method,
                total: Number(order.total),
                status: order.status,
                itemCount: items.length,
                createdAt: order.created_at
            };
        });

        res.status(200).json({
            status: 'success',
            data
        });
    } catch (error) {
        next(error);
    }
}

/*
==================================================
GET /api/orders/mine

Owner melihat item pesanan dari kantinnya.
==================================================
*/
export async function getMyOrders(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const stalls = await Stall.findAll({
            where: {
                owner_id: req.user!.id
            },
            attributes: ['id']
        });

        const stallIds = stalls.map(
            (stall) => Number(stall.id)
        );

        if (stallIds.length === 0) {
            res.status(200).json({
                status: 'success',
                data: []
            });
            return;
        }

        const orders = await Order.findAll({
            include: [
                {
                    model: OrderItem,
                    as: 'items',
                    where: {
                        stall_id: {
                            [Op.in]: stallIds
                        }
                    },
                    required: true
                }
            ],
            order: [
                ['created_at', 'DESC'],
                ['id', 'DESC']
            ]
        }) as OrderWithItems[];

        const data = orders.map((order) => {
            const items = order.items ?? [];

            const serializedItems = items.map(serializeItem);

            return {
                id: Number(order.id),
                orderCode: order.order_code,
                customerName: order.customer_name,
                phone: order.phone,
                paymentMethod: order.payment_method,
                note: order.note,
                status: order.status,
                createdAt: order.created_at,
                ownerTotal: serializedItems.reduce(
                    (sum, item) => sum + item.subtotal,
                    0
                ),
                items: serializedItems
            };
        });

        res.status(200).json({
            status: 'success',
            data
        });
    } catch (error) {
        next(error);
    }
}

/*
==================================================
GET /api/orders/:id

Admin melihat detail pesanan.
==================================================
*/
export async function getOrderDetail(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const id = Number(req.params.id);

        const order = await findOrderWithItems(id);

        if (!order) {
            throw new AppError(
                'Pesanan tidak ditemukan',
                404
            );
        }

        res.status(200).json({
            status: 'success',
            data: serializeOrder(
                order,
                order.items ?? []
            )
        });
    } catch (error) {
        next(error);
    }
}

/*
==================================================
PATCH /api/orders/:id/status

Admin mengubah status pesanan.
Audit dan perubahan status atomik.
==================================================
*/
export async function updateOrderStatus(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const id = Number(req.params.id);
        const input = req.body as UpdateOrderStatusInput;

        const updatedOrder = await sequelize.transaction(
            async (transaction) => {
                const order = await findOrderWithItems(
                    id,
                    transaction
                );

                if (!order) {
                    throw new AppError(
                        'Pesanan tidak ditemukan',
                        404
                    );
                }

                if (order.status !== 'confirmed') {
                    throw new AppError(
                        'Status pesanan sudah final dan tidak dapat diubah',
                        409
                    );
                }

                const previousStatus = order.status;

                await order.update(
                    {
                        status: input.status as OrderStatus,
                        updated_at: new Date()
                    },
                    { transaction }
                );

                await writeAuditLog(
                    {
                        user_id: req.user!.id,
                        action: 'UPDATE_ORDER_STATUS',
                        target_table: 'ORDERS',
                        target_id: order.id,
                        metadata: {
                            orderCode: order.order_code,
                            before: previousStatus,
                            after: input.status
                        }
                    },
                    transaction
                );

                const refreshedOrder = await findOrderWithItems(
                    id,
                    transaction
                );

                if (!refreshedOrder) {
                    throw new AppError(
                        'Pesanan tidak ditemukan',
                        404
                    );
                }

                return serializeOrder(
                    refreshedOrder,
                    refreshedOrder.items ?? []
                );
            }
        );

        res.status(200).json({
            status: 'success',
            message: 'Status pesanan berhasil diperbarui',
            data: updatedOrder
        });
    } catch (error) {
        next(error);
    }
}