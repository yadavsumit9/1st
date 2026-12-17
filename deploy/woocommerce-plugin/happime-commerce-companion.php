<?php
/**
 * Plugin Name: HappiMe Commerce Companion
 * Description: Free open-source WooCommerce extension for HappiMe component-level combination stock deduction (zero paid bundle plugins required) and HPOS compatibility.
 * Version: 1.0.0
 * Author: HappiMe
 * Requires at least: 6.4
 * Requires PHP: 8.1
 * WC requires at least: 8.5
 * WC tested up to: 9.6
 * License: GPL-2.0-or-later
 */

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Declare WooCommerce High-Performance Order Storage (HPOS) compatibility.
 */
add_action('before_woocommerce_init', function () {
    if (class_exists(\Automattic\WooCommerce\Utilities\FeaturesUtil::class)) {
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility(
            'custom_order_tables',
            __FILE__,
            true
        );
    }
});

/**
 * Official HappiMe 4 Combination SKU -> Component Variant SKU mapping.
 * Ensures combination orders deduct exact physical pack inventory (never phantom stock).
 *
 * - HM-COMBO-MOMENT (A Moment for Me., 20 Bites): 1x Calm 10 + 1x Period 10
 * - HM-COMBO-MIDDLE (In the Middle of It All., 30 Bites): 1x Calm 15 + 1x Period 15
 * - HM-COMBO-MONTH (A Month of Me., 56 Bites): 1x Calm 28 + 1x Period 28
 * - HM-COMBO-ALL (All of Me., 48 Bites): 1x Calm 28 + 2x Period 10
 */
function happime_get_combo_component_map(): array {
    return [
        'HM-COMBO-MOMENT' => [
            'HM-CALM-10'   => 1,
            'HM-PERIOD-10' => 1,
        ],
        'HM-COMBO-MIDDLE' => [
            'HM-CALM-15'   => 1,
            'HM-PERIOD-15' => 1,
        ],
        'HM-COMBO-MONTH' => [
            'HM-CALM-28'   => 1,
            'HM-PERIOD-28' => 1,
        ],
        'HM-COMBO-ALL' => [
            'HM-CALM-28'   => 1,
            'HM-PERIOD-10' => 2,
        ],
    ];
}

/**
 * Adjust component SKUs atomically when a WooCommerce order reduces or restores stock.
 */
function happime_adjust_combo_components(\WC_Order $order, string $operation): void {
    $meta_key = '_happime_combo_stock_reduced';
    $already_reduced = $order->get_meta($meta_key) === 'yes';

    if ($operation === 'decrease' && $already_reduced) {
        return;
    }
    if ($operation === 'increase' && !$already_reduced) {
        return;
    }

    $combo_map = happime_get_combo_component_map();
    $touched = false;

    foreach ($order->get_items() as $item) {
        if (!($item instanceof \WC_Order_Item_Product)) {
            continue;
        }
        $product = $item->get_product();
        if (!$product) {
            continue;
        }
        $sku = strtoupper(trim((string) $product->get_sku()));
        if (!isset($combo_map[$sku])) {
            continue;
        }

        $order_qty = max(1, (int) $item->get_quantity());
        foreach ($combo_map[$sku] as $component_sku => $units_per_combo) {
            $component_id = wc_get_product_id_by_sku($component_sku);
            if (!$component_id) {
                continue;
            }
            $component_product = wc_get_product($component_id);
            if (!$component_product || !$component_product->managing_stock()) {
                continue;
            }
            $delta = $order_qty * (int) $units_per_combo;
            wc_update_product_stock($component_product, $delta, $operation);
            $touched = true;
        }
    }

    if ($touched) {
        $order->update_meta_data($meta_key, $operation === 'decrease' ? 'yes' : 'no');
        $order->save_meta_data();
        $order->add_order_note(
            sprintf(
                'HappiMe Companion: %s underlying component pack stock for combination items.',
                $operation === 'decrease' ? 'Deducted' : 'Restored'
            )
        );
    }
}

add_action('woocommerce_reduce_order_stock', function ($order) {
    if ($order instanceof \WC_Order) {
        happime_adjust_combo_components($order, 'decrease');
    }
}, 20);

add_action('woocommerce_restore_order_stock', function ($order) {
    if ($order instanceof \WC_Order) {
        happime_adjust_combo_components($order, 'increase');
    }
}, 20);
