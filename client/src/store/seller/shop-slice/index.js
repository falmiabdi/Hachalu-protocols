import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  isLoading: false,
  shop: null,
  dashboardStats: null,
  orders: [],
  // Orders the seller can dispatch right now (paid, not yet in-transit,
  // no active DeliveryJob). Powers the "Post Dispatch" order picker.
  dispatchableOrders: [],
  // Why the picker is empty when it is — e.g. matched=3 but all on
  // existing jobs. Lets the UI explain that rather than say "nothing".
  dispatchableMeta: null,
  currentOrderDetails: null,
};

const BASE_URL = `${import.meta.env.VITE_API_URL}/api/seller`;

export const fetchShopProfile = createAsyncThunk(
  "/seller/fetchShopProfile",
  async () => {
    const response = await axios.get(`${BASE_URL}/shop`, {
      withCredentials: true,
    });
    return response?.data;
  }
);

export const updateShopProfile = createAsyncThunk(
  "/seller/updateShopProfile",
  async (formData) => {
    const response = await axios.put(`${BASE_URL}/shop`, formData, {
      headers: {
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });
    return response?.data;
  }
);

export const uploadShopImage = createAsyncThunk(
  "/seller/uploadShopImage",
  async (formData) => {
    const response = await axios.post(`${BASE_URL}/shop/upload-image`, formData, {
      withCredentials: true,
    });
    return response?.data;
  }
);

export const fetchSellerDashboard = createAsyncThunk(
  "/seller/fetchSellerDashboard",
  async () => {
    const response = await axios.get(`${BASE_URL}/dashboard`, {
      withCredentials: true,
    });
    return response?.data;
  }
);

export const fetchSellerOrders = createAsyncThunk(
  "/seller/fetchSellerOrders",
  async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const response = await axios.get(`${BASE_URL}/orders?${query}`, {
      withCredentials: true,
    });
    return response?.data;
  }
);

// Backs the "Post Dispatch" order picker. Pulls every paid sub-order
// the seller could legitimately dispatch — i.e. one that isn't already
// covered by an active DeliveryJob and hasn't moved past "shipped".
export const fetchDispatchableOrders = createAsyncThunk(
  "/seller/fetchDispatchableOrders",
  async () => {
    const response = await axios.get(`${BASE_URL}/orders/dispatchable`, {
      withCredentials: true,
    });
    return response?.data;
  }
);

export const updateSubOrderStatus = createAsyncThunk(
  "/seller/updateSubOrderStatus",
  async ({ orderId, subOrderId, status }) => {
    const response = await axios.put(
      `${BASE_URL}/orders/${orderId}/sub/${subOrderId}/status`,
      { status },
      {
        headers: {
          "Content-Type": "application/json",
        },
        withCredentials: true,
      }
    );
    return response?.data;
  }
);

const sellerShopSlice = createSlice({
  name: "sellerShop",
  initialState,
  reducers: {
    resetOrderDetails: (state) => {
      state.currentOrderDetails = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Shop profile
      .addCase(fetchShopProfile.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchShopProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.shop = action.payload.data;
      })
      .addCase(fetchShopProfile.rejected, (state) => {
        state.isLoading = false;
        state.shop = null;
      })
      // Dashboard analytics
      .addCase(fetchSellerDashboard.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchSellerDashboard.fulfilled, (state, action) => {
        state.isLoading = false;
        state.dashboardStats = action.payload.data;
      })
      .addCase(fetchSellerDashboard.rejected, (state) => {
        state.isLoading = false;
        state.dashboardStats = null;
      })
      // Orders list
      .addCase(fetchSellerOrders.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchSellerOrders.fulfilled, (state, action) => {
        state.isLoading = false;
        state.orders = action.payload.data || [];
      })
      .addCase(fetchSellerOrders.rejected, (state) => {
        state.isLoading = false;
        state.orders = [];
      })
      // Dispatchable orders — drives the Post Dispatch picker.
      .addCase(fetchDispatchableOrders.fulfilled, (state, action) => {
        state.dispatchableOrders = action.payload?.data || [];
        state.dispatchableMeta = action.payload?.meta || null;
      })
      .addCase(fetchDispatchableOrders.rejected, (state) => {
        state.dispatchableOrders = [];
        state.dispatchableMeta = null;
      });
  },
});

export const { resetOrderDetails } = sellerShopSlice.actions;
export default sellerShopSlice.reducer;
