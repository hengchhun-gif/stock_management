<?php

namespace App\Enums;

enum PermissionType: string
{
    case MANAGE_PRODUCTS = 'manage_products';
    case MANAGE_CATEGORIES = 'manage_categories';
    case MANAGE_STOCK = 'manage_stock';
    case CREATE_SALES = 'create_sales';
    case CHANGE_SELLING_PRICE = 'change_selling_price';
    case VIEW_LANDED_COST = 'view_landed_cost';
    case VIEW_PROFIT = 'view_profit';
    case DELETE_PRODUCTS = 'delete_products';
    case MANAGE_USERS = 'manage_users';

    public function defaultAllowed(): bool
    {
        return match ($this) {
            self::MANAGE_PRODUCTS,
            self::MANAGE_CATEGORIES,
            self::MANAGE_STOCK,
            self::CREATE_SALES => true,

            default => false,
        };
    }
}