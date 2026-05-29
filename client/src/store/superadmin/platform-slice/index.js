import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  isLoading: false,
  stats: null,
  shops: [],
  admins: [],
  config: null,
};

const BASE_URL = "https://ecomerceapplication.onrender.com/api/superadmin";

export const fetchPlatformStats = createAsyncThunk(
  "/superadmin/fetchPlatformStats",
  async () => {
    const response = await axios.get(`${BASE_URL}/stats`, {
      withCredentials: true,
    });
    return response?.data;
  }
);

export const fetchShopsQueue = createAsyncThunk(
  "/superadmin/fetchShopsQueue",
  async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const response = await axios.get(`${BASE_URL}/shops?${query}`, {
      withCredentials: true,
    });
    return response?.data;
  }
);

export const reviewShop = createAsyncThunk(
  "/superadmin/reviewShop",
  async ({ shopId, status, rejectionReason }) => {
    const response = await axios.put(
      `${BASE_URL}/shops/${shopId}/review`,
      { status, rejectionReason },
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

export const fetchAllAdmins = createAsyncThunk(
  "/superadmin/fetchAllAdmins",
  async () => {
    const response = await axios.get(`${BASE_URL}/admins`, {
      withCredentials: true,
    });
    return response?.data;
  }
);

export const createAdminUser = createAsyncThunk(
  "/superadmin/createAdminUser",
  async (formData) => {
    const response = await axios.post(`${BASE_URL}/admins`, formData, {
      headers: {
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });
    return response?.data;
  }
);

export const fetchPlatformConfig = createAsyncThunk(
  "/superadmin/fetchPlatformConfig",
  async () => {
    const response = await axios.get(`${BASE_URL}/config`, {
      withCredentials: true,
    });
    return response?.data;
  }
);

export const updatePlatformConfig = createAsyncThunk(
  "/superadmin/updatePlatformConfig",
  async (configData) => {
    const response = await axios.put(`${BASE_URL}/config`, configData, {
      headers: {
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });
    return response?.data;
  }
);

const superadminPlatformSlice = createSlice({
  name: "superadminPlatform",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Platform stats
      .addCase(fetchPlatformStats.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchPlatformStats.fulfilled, (state, action) => {
        state.isLoading = false;
        state.stats = action.payload.data;
      })
      .addCase(fetchPlatformStats.rejected, (state) => {
        state.isLoading = false;
        state.stats = null;
      })
      // Shops list / queue
      .addCase(fetchShopsQueue.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchShopsQueue.fulfilled, (state, action) => {
        state.isLoading = false;
        state.shops = action.payload.data || [];
      })
      .addCase(fetchShopsQueue.rejected, (state) => {
        state.isLoading = false;
        state.shops = [];
      })
      // Admins list
      .addCase(fetchAllAdmins.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAllAdmins.fulfilled, (state, action) => {
        state.isLoading = false;
        state.admins = action.payload.data || [];
      })
      .addCase(fetchAllAdmins.rejected, (state) => {
        state.isLoading = false;
        state.admins = [];
      })
      // Platform config
      .addCase(fetchPlatformConfig.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchPlatformConfig.fulfilled, (state, action) => {
        state.isLoading = false;
        state.config = action.payload.data;
      })
      .addCase(fetchPlatformConfig.rejected, (state) => {
        state.isLoading = false;
        state.config = null;
      });
  },
});

export default superadminPlatformSlice.reducer;
