import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { API_BASE_URL, getApiErrorMessage } from "@/lib/api";

const initialState = {
  isLoading: false,
  productList: [],
  productDetails: null,
};

export const fetchAllFilteredProducts = createAsyncThunk(
  "/products/fetchAllProducts",
  async ({ filterParams = {}, sortParams = "price-lowtohigh" } = {}, { rejectWithValue }) => {
    try {
      // Convert array values to comma-separated strings as expected by backend.
      const processedFilterParams = {};
      for (const [key, value] of Object.entries(filterParams)) {
        if (Array.isArray(value)) {
          processedFilterParams[key] = value.join(",");
        } else if (value) {
          processedFilterParams[key] = value;
        }
      }

      const query = new URLSearchParams({
        ...processedFilterParams,
        sortBy: sortParams,
      });

      const result = await axios.get(
        `${API_BASE_URL}/api/shop/products/get?${query}`
      );

      return result?.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || {
          success: false,
          message: getApiErrorMessage(
            error,
            "Failed to fetch products. Check that the server is running on port 5000."
          ),
        }
      );
    }
  }
);

export const fetchProductDetails = createAsyncThunk(
  "/products/fetchProductDetails",
  async (id, { rejectWithValue }) => {
    try {
      const result = await axios.get(
        `${API_BASE_URL}/api/shop/products/get/${id}`
      );

      return result?.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || {
          success: false,
          message: getApiErrorMessage(error, "Failed to fetch product details."),
        }
      );
    }
  }
);

const shoppingProductSlice = createSlice({
  name: "shoppingProducts",
  initialState,
  reducers: {
    setProductDetails: (state) => {
      state.productDetails = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllFilteredProducts.pending, (state, action) => {
        state.isLoading = true;
      })
      .addCase(fetchAllFilteredProducts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.productList = action.payload?.success ? action.payload.data || [] : [];
      })
      .addCase(fetchAllFilteredProducts.rejected, (state, action) => {
        state.isLoading = false;
        state.productList = [];
      })
      .addCase(fetchProductDetails.pending, (state, action) => {
        state.isLoading = true;
      })
      .addCase(fetchProductDetails.fulfilled, (state, action) => {
        state.isLoading = false;
        state.productDetails = action.payload.data;
      })
      .addCase(fetchProductDetails.rejected, (state, action) => {
        state.isLoading = false;
        state.productDetails = null;
      });
  },
});

export const { setProductDetails } = shoppingProductSlice.actions;

export default shoppingProductSlice.reducer;
