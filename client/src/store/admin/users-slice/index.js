import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { API_BASE_URL } from "@/lib/api";

const BASE_URL = `${API_BASE_URL}/api/admin`;

const initialState = {
  isLoading: false,
  users: [],
  pendingBadges: [],
  dashboard: null,
};

export const fetchAdminDashboard = createAsyncThunk(
  "/adminUsers/fetchAdminDashboard",
  async (_, { rejectWithValue }) => {
    try {
      const res = await axios.get(`${BASE_URL}/stats`, { withCredentials: true });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchAllUsers = createAsyncThunk(
  "/adminUsers/fetchAllUsers",
  async (params = {}, { rejectWithValue }) => {
    try {
      const query = new URLSearchParams(params).toString();
      const res = await axios.get(`${BASE_URL}/users?${query}`, { withCredentials: true });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const updateUserRole = createAsyncThunk(
  "/adminUsers/updateUserRole",
  async ({ userId, role }, { rejectWithValue }) => {
    try {
      const res = await axios.put(`${BASE_URL}/users/${userId}/role`, { role }, { withCredentials: true });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const setUserBan = createAsyncThunk(
  "/adminUsers/setUserBan",
  async ({ userId, isBanned }, { rejectWithValue }) => {
    try {
      const res = await axios.put(`${BASE_URL}/users/${userId}/ban`, { isBanned }, { withCredentials: true });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const resetUserPassword = createAsyncThunk(
  "/adminUsers/resetUserPassword",
  async (userId, { rejectWithValue }) => {
    try {
      const res = await axios.put(`${BASE_URL}/users/${userId}/reset-password`, {}, { withCredentials: true });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const deleteUser = createAsyncThunk(
  "/adminUsers/deleteUser",
  async (userId, { rejectWithValue }) => {
    try {
      const res = await axios.delete(`${BASE_URL}/users/${userId}`, { withCredentials: true });
      return { ...res.data, userId };
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// Badge review reuses the delivery verification endpoints (admin-gated)
export const fetchPendingBadges = createAsyncThunk(
  "/adminUsers/fetchPendingBadges",
  async (_, { rejectWithValue }) => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/delivery/verification/pending`, {
        withCredentials: true,
      });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const reviewBadge = createAsyncThunk(
  "/adminUsers/reviewBadge",
  async ({ agentId, badgeType, status }, { rejectWithValue }) => {
    try {
      const res = await axios.put(
        `${API_BASE_URL}/api/delivery/verification/review/${agentId}`,
        { badgeType, status },
        { withCredentials: true }
      );
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const usersSlice = createSlice({
  name: "adminUsers",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllUsers.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAllUsers.fulfilled, (state, action) => {
        state.isLoading = false;
        state.users = action.payload.data || [];
      })
      .addCase(fetchAllUsers.rejected, (state) => {
        state.isLoading = false;
      })
      .addCase(deleteUser.fulfilled, (state, action) => {
        state.users = state.users.filter((u) => u._id !== action.payload.userId);
      })
      .addCase(setUserBan.fulfilled, (state, action) => {
        const u = state.users.find((x) => x._id === action.payload.data._id);
        if (u) u.isBanned = action.payload.data.isBanned;
      })
      .addCase(updateUserRole.fulfilled, (state, action) => {
        const u = state.users.find((x) => x._id === action.payload.data._id);
        if (u) u.role = action.payload.data.role;
      })
      .addCase(fetchPendingBadges.fulfilled, (state, action) => {
        state.pendingBadges = action.payload.data || [];
      })
      .addCase(fetchAdminDashboard.fulfilled, (state, action) => {
        state.dashboard = action.payload.data;
      });
  },
});

export default usersSlice.reducer;
