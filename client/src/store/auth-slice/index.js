import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { API_BASE_URL, getApiErrorMessage } from "@/lib/api";

const initialState = {
  isAuthenticated: false,
  // Gates the one-time startup auth check (full-screen skeleton in App).
  // Kept separate from `isLoading` so action thunks (register/login) don't
  // unmount the whole app mid-flow and throw away local component state.
  authChecking: true,
  isLoading: false,
  user: null,
};

export const registerUser = createAsyncThunk(
  "/auth/register",
  async (formData, { rejectWithValue }) => {
    console.log("[thunk:registerUser] POST /api/auth/register", { email: formData?.email, role: formData?.role });
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/register`,
        formData,
        { withCredentials: true }
      );
      console.log(
        "[thunk:registerUser] ← response",
        {
          status: response.status,
          success: response.data?.success,
          verificationRequired: response.data?.verificationRequired,
          emailSent: response.data?.emailSent,
        }
      );
      return response.data;
    } catch (error) {
      console.error(
        "[thunk:registerUser] ✗ request failed",
        { status: error.response?.status, data: error.response?.data, message: error.message }
      );
      return rejectWithValue(
        error.response?.data || {
          success: false,
          message: getApiErrorMessage(
            error,
            "Registration failed. Check that the server is running on port 5000."
          ),
        }
      );
    }
  }
);

export const loginUser = createAsyncThunk(
  "/auth/login",
  async (formData, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/login`,
        formData,
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || {
          success: false,
          message: getApiErrorMessage(
            error,
            "Login failed. Check that the server is running on port 5000."
          ),
        }
      );
    }
  }
);

export const verifyTwoFactor = createAsyncThunk(
  "/auth/verify2fa",
  async ({ email, code }, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/verify-2fa`,
        { email, code },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || {
          success: false,
          message: getApiErrorMessage(error, "Verification failed."),
        }
      );
    }
  }
);

export const resendOtp = createAsyncThunk(
  "/auth/resendOtp",
  async ({ email }, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/resend-otp`,
        { email },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || { success: false, message: getApiErrorMessage(error, "Could not resend code.") }
      );
    }
  }
);

// Verify-before-persist registration: confirms the OTP for a pending
// registration and creates the account. Does NOT log the user in —
// the component navigates to the login page on success.
export const verifyRegistration = createAsyncThunk(
  "/auth/verifyRegistration",
  async ({ email, code }, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/verify-registration`,
        { email, code },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || {
          success: false,
          message: getApiErrorMessage(error, "Verification failed."),
        }
      );
    }
  }
);

export const resendRegistrationOtp = createAsyncThunk(
  "/auth/resendRegistrationOtp",
  async ({ email }, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/resend-registration-otp`,
        { email },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || { success: false, message: getApiErrorMessage(error, "Could not resend code.") }
      );
    }
  }
);

// Account media (avatar + banner) — any role.
export const fetchAccountMedia = createAsyncThunk(
  "/auth/fetchAccountMedia",
  async (_, { rejectWithValue }) => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/auth/account/media`, {
        withCredentials: true,
      });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { success: false, message: getApiErrorMessage(error, "Failed to load media.") });
    }
  }
);

export const updateAccountMedia = createAsyncThunk(
  "/auth/updateAccountMedia",
  async ({ profilePhoto, profileBanner }, { rejectWithValue }) => {
    try {
      const res = await axios.put(
        `${API_BASE_URL}/api/auth/account/media`,
        { profilePhoto, profileBanner },
        { withCredentials: true }
      );
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { success: false, message: getApiErrorMessage(error, "Update failed.") });
    }
  }
);

export const forgotPassword = createAsyncThunk(
  "/auth/forgotPassword",
  async ({ email }, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/forgot-password`,
        { email },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || { success: false, message: getApiErrorMessage(error, "Request failed.") }
      );
    }
  }
);

export const resetPassword = createAsyncThunk(
  "/auth/resetPassword",
  async (payload, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/reset-password`,
        payload,
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || { success: false, message: getApiErrorMessage(error, "Reset failed.") }
      );
    }
  }
);

export const logoutUser = createAsyncThunk(
  "/auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/logout`,
        {},
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || { success: false, message: "Logout failed." }
      );
    }
  }
);

export const checkAuth = createAsyncThunk(
  "/auth/checkauth",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/auth/check-auth`, {
        withCredentials: true,
        headers: {
          "Cache-Control":
            "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || { success: false, message: "Not authenticated." }
      );
    }
  }
);

/* refreshUser — same network call as checkAuth, but does NOT touch
   `authChecking`. Use this when an already-authenticated page wants to
   pull a fresh user payload (e.g. to pick up a new verificationStatus
   after admin verification) without unmounting the route tree. */
export const refreshUser = createAsyncThunk(
  "/auth/refreshUser",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/auth/check-auth`, {
        withCredentials: true,
        headers: {
          "Cache-Control":
            "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || { success: false, message: "Not authenticated." }
      );
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser: (state, action) => {},
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
      })
      .addCase(registerUser.rejected, (state) => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
      })
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        if (action.payload?.success && action.payload?.user) {
          state.user = action.payload.user;
          state.isAuthenticated = true;
        } else {
          state.user = null;
          state.isAuthenticated = false;
        }
      })
      .addCase(loginUser.rejected, (state) => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
      })
      .addCase(verifyTwoFactor.fulfilled, (state, action) => {
        state.isLoading = false;
        if (action.payload?.success && action.payload?.user) {
          state.user = action.payload.user;
          state.isAuthenticated = true;
        }
      })
      .addCase(checkAuth.pending, (state) => {
        state.authChecking = true;
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.authChecking = false;
        state.user = action.payload.success ? action.payload.user : null;
        state.isAuthenticated = action.payload.success;
      })
      .addCase(checkAuth.rejected, (state) => {
        state.authChecking = false;
        state.user = null;
        state.isAuthenticated = false;
      })
      /* refreshUser — quietly updates the cached user payload without
         flipping authChecking, so the app shell stays mounted. */
      .addCase(refreshUser.fulfilled, (state, action) => {
        if (action.payload?.success && action.payload?.user) {
          state.user = action.payload.user;
          state.isAuthenticated = true;
        }
      })
      /* updateAccountMedia — keep the cached user's avatar/banner in sync so
         the account banner, navbar avatar, etc. update live after a change,
         without waiting for the next auth refresh. */
      .addCase(updateAccountMedia.fulfilled, (state, action) => {
        const media = action.payload?.data;
        if (state.user && media) {
          state.user.profilePhoto = media.profilePhoto || "";
          state.user.profileBanner = media.profileBanner || "";
        }
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
      });
  },
});

export const { setUser } = authSlice.actions;
export default authSlice.reducer;
