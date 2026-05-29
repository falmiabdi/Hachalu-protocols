import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  isLoading: false,
  productList: [],
};

const BASE_URL = "https://ecomerceapplication.onrender.com/api/seller";

export const uploadSellerProductImage = createAsyncThunk(
  "/seller/uploadSellerProductImage",
  async (formData) => {
    const response = await axios.post(
      `${BASE_URL}/products/upload-image`,
      formData,
      {
        withCredentials: true,
      }
    );
    return response?.data;
  }
);

export const fetchSellerProducts = createAsyncThunk(
  "/seller/fetchSellerProducts",
  async () => {
    const response = await axios.get(
      `${BASE_URL}/products`,
      {
        withCredentials: true,
      }
    );
    return response?.data;
  }
);

export const addSellerProduct = createAsyncThunk(
  "/seller/addSellerProduct",
  async (formData) => {
    const response = await axios.post(
      `${BASE_URL}/products`,
      formData,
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

export const editSellerProduct = createAsyncThunk(
  "/seller/editSellerProduct",
  async ({ id, formData }) => {
    const response = await axios.put(
      `${BASE_URL}/products/${id}`,
      formData,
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

export const deleteSellerProduct = createAsyncThunk(
  "/seller/deleteSellerProduct",
  async (id) => {
    const response = await axios.delete(
      `${BASE_URL}/products/${id}`,
      {
        withCredentials: true,
      }
    );
    return response?.data;
  }
);

const sellerProductsSlice = createSlice({
  name: "sellerProducts",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSellerProducts.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchSellerProducts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.productList = action.payload.data || [];
      })
      .addCase(fetchSellerProducts.rejected, (state) => {
        state.isLoading = false;
        state.productList = [];
      });
  },
});

export default sellerProductsSlice.reducer;
