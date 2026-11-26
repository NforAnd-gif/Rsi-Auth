import { Router } from 'express';

import {
    createOrder,
    getAllOrders,
    getMyOrders,
    getOrderDetail,
    updateOrderStatus
} from '../controllers/orderController';

import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { validate } from '../middlewares/validate';

import {
    createOrderSchema,
    updateOrderStatusSchema,
    orderIdParamSchema
} from '../schemas/orderSchema';

const router = Router();

/*
==================================================
POST /api/orders
Customer membuat pesanan.
==================================================
*/
router.post(
    '/',
    authenticate,
    authorize('customer'),
    validate(createOrderSchema, 'body'),
    createOrder
);

/*
==================================================
GET /api/orders/mine
Owner melihat pesanan kantinnya.
==================================================
*/
router.get(
    '/mine',
    authenticate,
    authorize('owner'),
    getMyOrders
);

/*
==================================================
GET /api/orders
Admin melihat seluruh pesanan.
==================================================
*/
router.get(
    '/',
    authenticate,
    authorize('admin'),
    getAllOrders
);

/*
==================================================
GET /api/orders/:id
Admin melihat detail pesanan.
==================================================
*/
router.get(
    '/:id',
    authenticate,
    authorize('admin'),
    validate(orderIdParamSchema, 'params'),
    getOrderDetail
);

/*
==================================================
PATCH /api/orders/:id/status
Admin mengubah status pesanan.
==================================================
*/
router.patch(
    '/:id/status',
    authenticate,
    authorize('admin'),
    validate(orderIdParamSchema, 'params'),
    validate(updateOrderStatusSchema, 'body'),
    updateOrderStatus
);

export default router;