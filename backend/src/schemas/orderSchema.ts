import { z } from 'zod';

const orderItemSchema = z
    .object({
        menuId: z
            .number()
            .int('menuId harus berupa bilangan bulat')
            .positive('menuId harus lebih besar dari 0'),

        quantity: z
            .number()
            .int('quantity harus berupa bilangan bulat')
            .min(1, 'quantity minimal 1')
            .max(20, 'quantity maksimal 20')
    })
    .strict();

export const createOrderSchema = z
    .object({
        customerName: z
            .string()
            .trim()
            .min(2, 'Nama penerima minimal 2 karakter')
            .max(80, 'Nama penerima maksimal 80 karakter'),

        phone: z
            .string()
            .trim()
            .min(9, 'Nomor telepon minimal 9 karakter')
            .max(20, 'Nomor telepon maksimal 20 karakter')
            .regex(
                /^[0-9+\-\s]+$/,
                'Nomor telepon hanya boleh berisi angka, spasi, +, atau -'
            )
            .transform((value) => value.replace(/\D/g, ''))
            .refine(
                (value) => value.length >= 9 && value.length <= 15,
                'Nomor telepon harus terdiri dari 9 sampai 15 digit'
            ),

        paymentMethod: z.enum([
            'cash',
            'qris',
            'transfer'
        ]),

        note: z
            .string()
            .trim()
            .max(200, 'Catatan maksimal 200 karakter')
            .optional()
            .default(''),

        items: z
            .array(orderItemSchema)
            .min(1, 'Pesanan minimal berisi satu menu')
            .max(20, 'Maksimal 20 jenis menu per pesanan')
            .superRefine((items, context) => {
                const menuIds = new Set<number>();

                items.forEach((item, index) => {
                    if (menuIds.has(item.menuId)) {
                        context.addIssue({
                            code: 'custom',
                            path: [index, 'menuId'],
                            message: 'Menu yang sama tidak boleh dikirim dua kali'
                        });
                    }

                    menuIds.add(item.menuId);
                });
            })
    })
    .strict();

export const updateOrderStatusSchema = z
    .object({
        status: z.enum([
            'completed',
            'cancelled'
        ])
    })
    .strict();

export const orderIdParamSchema = z
    .object({
        id: z.coerce
            .number()
            .int('ID pesanan harus berupa bilangan bulat')
            .positive('ID pesanan harus lebih besar dari 0')
    })
    .strict();

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export type UpdateOrderStatusInput = z.infer<
    typeof updateOrderStatusSchema
>;

export type OrderStatus = 'confirmed' | 'completed' | 'cancelled';