import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  isLoading: false,
  availableOrders: [],
  activeOrders: [],
  earningsStats: null,
};

const BASE_URL = "https://ecomerceapplication.onrender.com/api/delivery";

export const fetchAvailableOrders = createAsyncThunk(
  "/delivery/fetchAvailableOrders",
  async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const response = await axios.get(`${BASE_URL}/available?${query}`, {
      withCredentials: true,
    });
    return response?.data;
  }
);

export const selfAssignOrder = createAsyncThunk(
  "/delivery/selfAssignOrder",
  async ({ orderId, subOrderId }) => {
    const response = await axios.post(
      `${BASE_URL}/assign`,
      { orderId, subOrderId },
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

export const fetchMyActiveOrders = createAsyncThunk(
  "/delivery/fetchMyActiveOrders",
  async () => {
    const response = await axios.get(`${BASE_URL}/my-orders`, {
      withCredentials: true,
    });
    return response?.data;
  }
);

export const updateDeliveryTracking = createAsyncThunk(
  "/delivery/updateDeliveryTracking",
  async ({ orderId, subOrderId, status, currentLocation, note }) => {
    const response = await axios.put(
      `${BASE_URL}/tracking`,
      { orderId, subOrderId, status, currentLocation, note },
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

export const fetchAgentEarnings = createAsyncThunk(
  "/delivery/fetchAgentEarnings",
  async () => {
    const response = await axios.get(`${BASE_URL}/earnings`, {
      withCredentials: true,
    });
    return response?.data;
  }
);

const deliveryTrackingSlice = createSlice({
  name: "deliveryTracking",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Available orders queue
      .addCase(fetchAvailableOrders.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAvailableOrders.fulfilled, (state, action) => {
        state.isLoading = false;
        state.availableOrders = action.payload.data || [];
      })
      .addCase(fetchAvailableOrders.rejected, (state) => {
        state.isLoading = false;
        state.availableOrders = [];
      })
      // My active transit orders
      .addCase(fetchMyActiveOrders.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchMyActiveOrders.fulfilled, (state, action) => {
        state.isLoading = false;
        state.activeOrders = action.payload.data || [];
      })
      .addCase(fetchMyActiveOrders.rejected, (state) => {
        state.isLoading = false;
        state.activeOrders = [];
      })
      // Agent earnings
      .addCase(fetchAgentEarnings.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAgentEarnings.fulfilled, (state, action) => {
        state.isLoading = false;
        state.earningsStats = action.payload.data;
      })
      .addCase(fetchAgentEarnings.rejected, (state) => {
        state.isLoading = false;
        state.earningsStats = null;
      });
  },
});

export default deliveryTrackingSlice.reducer;
