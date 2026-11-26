import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

class Order extends Model {
    declare id: number;
    declare order_code: string;
    declare customer_id: number;
    declare customer_name: string;
    declare phone: string;
    declare payment_method: 'cash' | 'qris' | 'transfer';
    declare note: string | null;
    declare total: number;
    declare status: 'confirmed' | 'completed' | 'cancelled';
    declare created_at: Date;
    declare updated_at: Date | null;
}

Order.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },

        order_code: {
            type: DataTypes.STRING(30),
            allowNull: false,
            unique: true
        },

        customer_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        customer_name: {
            type: DataTypes.STRING(80),
            allowNull: false
        },

        phone: {
            type: DataTypes.STRING(20),
            allowNull: false
        },

        payment_method: {
            type: DataTypes.STRING(20),
            allowNull: false,
            validate: {
                isIn: [['cash', 'qris', 'transfer']]
            }
        },

        note: {
            type: DataTypes.STRING(200),
            allowNull: true
        },

        total: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: 0,
                isInt: true
            }
        },

        status: {
            type: DataTypes.STRING(20),
            allowNull: false,
            defaultValue: 'confirmed',
            validate: {
                isIn: [['confirmed', 'completed', 'cancelled']]
            }
        },

        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        },

        updated_at: {
            type: DataTypes.DATE,
            allowNull: true
        }
    },
    {
        sequelize,
        tableName: 'ORDERS',
        timestamps: false
    }
);

export default Order;