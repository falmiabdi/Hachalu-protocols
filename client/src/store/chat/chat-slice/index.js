import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { API_BASE_URL } from "@/lib/api";

const BASE_URL = `${API_BASE_URL}/api/chat`;

const initialState = {
  isLoading: false,
  conversations: [],
  activeConversation: null,
  messages: [],
};

// Find-or-create a conversation for an order sub-order or a delivery job.
// payload: { context: "order", orderId, subOrderId } | { context: "job", jobId }
export const openConversation = createAsyncThunk(
  "/chat/openConversation",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await axios.post(`${BASE_URL}/conversations`, payload, {
        withCredentials: true,
      });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchConversations = createAsyncThunk(
  "/chat/fetchConversations",
  async (_, { rejectWithValue }) => {
    try {
      const res = await axios.get(`${BASE_URL}/conversations`, {
        withCredentials: true,
      });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchMessages = createAsyncThunk(
  "/chat/fetchMessages",
  async (conversationId, { rejectWithValue }) => {
    try {
      const res = await axios.get(
        `${BASE_URL}/conversations/${conversationId}/messages`,
        { withCredentials: true }
      );
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const sendMessage = createAsyncThunk(
  "/chat/sendMessage",
  async ({ conversationId, text }, { rejectWithValue }) => {
    try {
      const res = await axios.post(
        `${BASE_URL}/conversations/${conversationId}/messages`,
        { text },
        { withCredentials: true }
      );
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    // Append a message arriving over the socket (dedupe by _id)
    receiveMessage(state, action) {
      const msg = action.payload;
      if (
        state.activeConversation &&
        msg.conversation === state.activeConversation._id &&
        !state.messages.some((m) => m._id === msg._id)
      ) {
        state.messages.push(msg);
      }
    },
    clearActiveConversation(state) {
      state.activeConversation = null;
      state.messages = [];
    },
    // Set the active conversation directly (e.g. admin clicking a thread in the inbox)
    setActiveConversation(state, action) {
      state.activeConversation = action.payload;
      state.messages = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(openConversation.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(openConversation.fulfilled, (state, action) => {
        state.isLoading = false;
        state.activeConversation = action.payload.data;
        state.messages = [];
      })
      .addCase(openConversation.rejected, (state) => {
        state.isLoading = false;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.conversations = action.payload.data || [];
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.messages = action.payload.data || [];
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        // Optimistically add our own message if the socket echo hasn't landed
        const msg = action.payload.data;
        if (msg && !state.messages.some((m) => m._id === msg._id)) {
          state.messages.push(msg);
        }
      });
  },
});

export const { receiveMessage, clearActiveConversation, setActiveConversation } = chatSlice.actions;
export default chatSlice.reducer;
