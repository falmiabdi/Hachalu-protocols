import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { API_BASE_URL } from "@/lib/api";

const BASE_URL = `${API_BASE_URL}/api/shop/wishlist`;

const initialState = {
  isLoading: false,
  items: [], // populated product docs
  ids: [], // quick membership lookup
};

export const fetchWishlist = createAsyncThunk(
  "/wishlist/fetch",
  async (_, { rejectWithValue }) => {
    try {
      const res = await axios.get(BASE_URL, { withCredentials: true });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const addToWishlist = createAsyncThunk(
  "/wishlist/add",
  async (productId, { rejectWithValue }) => {
    try {
      const res = await axios.post(BASE_URL, { productId }, { withCredentials: true });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const removeFromWishlist = createAsyncThunk(
  "/wishlist/remove",
  async (productId, { rejectWithValue }) => {
    try {
      const res = await axios.delete(`${BASE_URL}/${productId}`, { withCredentials: true });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  reducers: {
    clearWishlist(state) {
      state.items = [];
      state.ids = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload.data || [];
        state.ids = (action.payload.data || []).map((p) => p._id);
      })
      .addCase(fetchWishlist.rejected, (state) => {
        state.isLoading = false;
      })
      // add/remove return the raw id array
      .addCase(addToWishlist.fulfilled, (state, action) => {
        state.ids = action.payload.data || [];
      })
      .addCase(removeFromWishlist.fulfilled, (state, action) => {
        const ids = action.payload.data || [];
        state.ids = ids;
        state.items = state.items.filter((p) => ids.includes(p._id));
      });
  },
});

export const { clearWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;
