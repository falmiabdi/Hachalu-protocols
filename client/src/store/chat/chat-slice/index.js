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
  async ({ conversationId, text, attachments, type, replyTo, cardData }, { rejectWithValue }) => {
    try {
      const res = await axios.post(
        `${BASE_URL}/conversations/${conversationId}/messages`,
        { text, attachments, type, replyTo, cardData },
        { withCredentials: true }
      );
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const editMessage = createAsyncThunk(
  "/chat/editMessage",
  async ({ messageId, text }, { rejectWithValue }) => {
    try {
      const res = await axios.patch(
        `${BASE_URL}/messages/${messageId}`,
        { text },
        { withCredentials: true }
      );
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// scope: "everyone" → tombstone for all; "me" → hide locally only
export const deleteMessage = createAsyncThunk(
  "/chat/deleteMessage",
  async ({ messageId, scope = "everyone" }, { rejectWithValue }) => {
    try {
      if (scope === "me") {
        await axios.post(`${BASE_URL}/messages/${messageId}/delete-for-me`, {}, { withCredentials: true });
      } else {
        await axios.delete(`${BASE_URL}/messages/${messageId}`, { withCredentials: true });
      }
      return { messageId, scope };
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const reactToMessage = createAsyncThunk(
  "/chat/reactToMessage",
  async ({ messageId, emoji }, { rejectWithValue }) => {
    try {
      const res = await axios.post(
        `${BASE_URL}/messages/${messageId}/react`,
        { emoji },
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
    // Replace a message in place (socket "message:updated" — edit/react).
    applyMessageUpdate(state, action) {
      const msg = action.payload;
      const i = state.messages.findIndex((m) => m._id === msg._id);
      if (i !== -1) state.messages[i] = { ...state.messages[i], ...msg };
    },
    // Mark a message as a tombstone (socket "message:deleted").
    applyMessageDelete(state, action) {
      const id = action.payload?._id || action.payload;
      const i = state.messages.findIndex((m) => m._id === id);
      if (i !== -1) {
        state.messages[i] = {
          ...state.messages[i],
          deleted: true,
          text: "",
          attachments: [],
          reactions: [],
        };
      }
    },
    // Remove a message from this client's list (delete-for-me).
    removeMessageLocal(state, action) {
      state.messages = state.messages.filter((m) => m._id !== action.payload);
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
      })
      .addCase(editMessage.fulfilled, (state, action) => {
        const msg = action.payload.data;
        const i = state.messages.findIndex((m) => m._id === msg._id);
        if (i !== -1) state.messages[i] = { ...state.messages[i], ...msg };
      })
      .addCase(reactToMessage.fulfilled, (state, action) => {
        const msg = action.payload.data;
        const i = state.messages.findIndex((m) => m._id === msg._id);
        if (i !== -1) state.messages[i] = { ...state.messages[i], ...msg };
      })
      .addCase(deleteMessage.fulfilled, (state, action) => {
        const { messageId, scope } = action.payload;
        if (scope === "me") {
          state.messages = state.messages.filter((m) => m._id !== messageId);
        } else {
          const i = state.messages.findIndex((m) => m._id === messageId);
          if (i !== -1) {
            state.messages[i] = {
              ...state.messages[i],
              deleted: true,
              text: "",
              attachments: [],
              reactions: [],
            };
          }
        }
      });
  },
});

export const {
  receiveMessage,
  applyMessageUpdate,
  applyMessageDelete,
  removeMessageLocal,
  clearActiveConversation,
  setActiveConversation,
} = chatSlice.actions;
export default chatSlice.reducer;
