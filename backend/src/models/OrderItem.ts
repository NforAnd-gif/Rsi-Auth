import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

class OrderItem extends Model {
    declare id: number;
    declare order_id: number;
    declare menu_id: number | null;
    declare stall_id: number | null;
    declare stall_name: string;
    declare menu_name: string;
    declare unit_price: number;
    declare quantity: number;
    declare subtotal: number;
}

OrderItem.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },

        order_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        menu_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },

        stall_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },

        stall_name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },

        menu_name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },

        unit_price: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: 0,
                isInt: true
            }
        },

        quantity: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: 1,
                max: 20,
                isInt: true
            }
        },

        subtotal: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: 0,
                isInt: true
            }
        }
    },
    {
        sequelize,
        tableName: 'ORDER_ITEMS',
        timestamps: false
    }
);

export default OrderItem;