import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./auth-slice";
import adminProductsSlice from "./admin/products-slice";
import adminOrderSlice from "./admin/order-slice";

import shopProductsSlice from "./shop/products-slice";
import shopCartSlice from "./shop/cart-slice";
import shopAddressSlice from "./shop/address-slice";
import shopOrderSlice from "./shop/order-slice";
import shopSearchSlice from "./shop/search-slice";
import shopReviewSlice from "./shop/review-slice";
import commonFeatureSlice from "./common-slice";

// Multi-Vendor Role Slices
import sellerProductsSlice from "./seller/products-slice";
import sellerShopSlice from "./seller/shop-slice";
import superadminPlatformSlice from "./superadmin/platform-slice";
import deliveryTrackingSlice from "./delivery/tracking-slice";

const store = configureStore({
  reducer: {
    auth: authReducer,

    adminProducts: adminProductsSlice,
    adminOrder: adminOrderSlice,

    shopProducts: shopProductsSlice,
    shopCart: shopCartSlice,
    shopAddress: shopAddressSlice,
    shopOrder: shopOrderSlice,
    shopSearch: shopSearchSlice,
    shopReview: shopReviewSlice,

    commonFeature: commonFeatureSlice,

    // Register Multi-Vendor Slices
    sellerProducts: sellerProductsSlice,
    sellerShop: sellerShopSlice,
    superadminPlatform: superadminPlatformSlice,
    deliveryTracking: deliveryTrackingSlice,
  },
});

export default store;
