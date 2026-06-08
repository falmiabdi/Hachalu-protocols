import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { API_BASE_URL } from "@/lib/api";

const initialState = {
  isLoading: false,
  // Posted jobs (for sellers/users)
  myPostedJobs: [],
  // For Delivery Agents
  availableJobs: [],
  myApplications: [],
  myContracts: [],
  earningsStats: null,
  // Job Detail
  jobDetails: null,
  // Agent's own delivery profile
  deliveryProfile: null,
  // Directory of agents a poster can invite
  availableAgents: [],
};

// Reuse the shared, fallback-protected base (defaults to http://localhost:5000
// when VITE_API_URL is unset) so delivery calls can never silently point at
// "undefined/api/delivery" — which 404s and looks like an auth failure.
const BASE_URL = `${API_BASE_URL}/api/delivery`;

// ─── POSTER ACTIONS ─────────────────────────────────────────────────────────────

export const createDeliveryJob = createAsyncThunk(
  "/delivery/createDeliveryJob",
  async (jobData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${BASE_URL}/jobs`, jobData, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchMyPostedJobs = createAsyncThunk(
  "/delivery/fetchMyPostedJobs",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${BASE_URL}/jobs/my-posted`, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchJobDetails = createAsyncThunk(
  "/delivery/fetchJobDetails",
  async (jobId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${BASE_URL}/jobs/${jobId}`, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const selectAgentForJob = createAsyncThunk(
  "/delivery/selectAgentForJob",
  async ({ jobId, agentId, proposedPrice, artisanSignature }, { rejectWithValue }) => {
    try {
      const response = await axios.put(
        `${BASE_URL}/jobs/${jobId}/select-agent`,
        { agentId, proposedPrice, artisanSignature },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchAvailableAgents = createAsyncThunk(
  "/delivery/fetchAvailableAgents",
  async (params = {}, { rejectWithValue }) => {
    try {
      const query = new URLSearchParams(params).toString();
      const response = await axios.get(`${BASE_URL}/agents?${query}`, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const inviteAgent = createAsyncThunk(
  "/delivery/inviteAgent",
  async ({ jobId, agentId }, { rejectWithValue }) => {
    try {
      const response = await axios.put(
        `${BASE_URL}/jobs/${jobId}/invite`,
        { agentId },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const signContract = createAsyncThunk(
  "/delivery/signContract",
  async ({ jobId, signature }, { rejectWithValue }) => {
    try {
      const response = await axios.put(
        `${BASE_URL}/jobs/${jobId}/sign`,
        { signature },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// ─── AGENT ACTIONS ──────────────────────────────────────────────────────────────

export const browseJobs = createAsyncThunk(
  "/delivery/browseJobs",
  async (params = {}, { rejectWithValue }) => {
    try {
      const query = new URLSearchParams(params).toString();
      const response = await axios.get(`${BASE_URL}/jobs/browse?${query}`, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const applyForJob = createAsyncThunk(
  "/delivery/applyForJob",
  async ({ jobId, proposedPrice, proposalText, agentSignature }, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${BASE_URL}/jobs/${jobId}/apply`,
        { proposedPrice, proposalText, agentSignature },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchMyApplications = createAsyncThunk(
  "/delivery/fetchMyApplications",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${BASE_URL}/jobs/my-applications`, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchMyContracts = createAsyncThunk(
  "/delivery/fetchMyContracts",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${BASE_URL}/jobs/my-contracts`, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const updateJobStatus = createAsyncThunk(
  "/delivery/updateJobStatus",
  async ({ jobId, status, note, location }, { rejectWithValue }) => {
    try {
      const response = await axios.put(
        `${BASE_URL}/jobs/${jobId}/status`,
        { status, note, location },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const submitDeliveryProof = createAsyncThunk(
  "/delivery/submitDeliveryProof",
  async ({ jobId, deliveryProof }, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${BASE_URL}/jobs/${jobId}/proof`,
        { deliveryProof },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchAgentPublicProfile = createAsyncThunk(
  "/delivery/fetchAgentPublicProfile",
  async (agentId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${BASE_URL}/agents/${agentId}/public`, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchAgentEarnings = createAsyncThunk(
  "/delivery/fetchAgentEarnings",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${BASE_URL}/earnings`, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// ─── VERIFICATION ACTIONS ───────────────────────────────────────────────────────

export const fetchMyDeliveryProfile = createAsyncThunk(
  "/delivery/fetchMyDeliveryProfile",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${BASE_URL}/profile`, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const updateDeliveryProfile = createAsyncThunk(
  "/delivery/updateDeliveryProfile",
  async (profileData, { rejectWithValue }) => {
    try {
      const response = await axios.put(`${BASE_URL}/profile`, profileData, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const requestBadge = createAsyncThunk(
  "/delivery/requestBadge",
  async ({ badgeType, documentUrl }, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${BASE_URL}/verification/badge`,
        { badgeType, documentUrl },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const deliveryTrackingSlice = createSlice({
  name: "deliveryTracking",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Fetch Posted Jobs
      .addCase(fetchMyPostedJobs.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchMyPostedJobs.fulfilled, (state, action) => {
        state.isLoading = false;
        state.myPostedJobs = action.payload.data || [];
      })
      .addCase(fetchMyPostedJobs.rejected, (state) => {
        state.isLoading = false;
        state.myPostedJobs = [];
      })
      // Fetch Job Details
      .addCase(fetchJobDetails.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchJobDetails.fulfilled, (state, action) => {
        state.isLoading = false;
        state.jobDetails = action.payload.data;
      })
      .addCase(fetchJobDetails.rejected, (state) => {
        state.isLoading = false;
        state.jobDetails = null;
      })
      // Browse Jobs
      .addCase(browseJobs.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(browseJobs.fulfilled, (state, action) => {
        state.isLoading = false;
        state.availableJobs = action.payload.data || [];
      })
      .addCase(browseJobs.rejected, (state) => {
        state.isLoading = false;
        state.availableJobs = [];
      })
      // Fetch My Applications
      .addCase(fetchMyApplications.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchMyApplications.fulfilled, (state, action) => {
        state.isLoading = false;
        state.myApplications = action.payload.data || [];
      })
      .addCase(fetchMyApplications.rejected, (state) => {
        state.isLoading = false;
        state.myApplications = [];
      })
      // Fetch My Contracts
      .addCase(fetchMyContracts.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchMyContracts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.myContracts = action.payload.data || [];
      })
      .addCase(fetchMyContracts.rejected, (state) => {
        state.isLoading = false;
        state.myContracts = [];
      })
      // Available agents (invite directory)
      .addCase(fetchAvailableAgents.fulfilled, (state, action) => {
        state.availableAgents = action.payload.data || [];
      })
      // Delivery profile
      .addCase(fetchMyDeliveryProfile.fulfilled, (state, action) => {
        state.deliveryProfile = action.payload.data;
      })
      .addCase(updateDeliveryProfile.fulfilled, (state, action) => {
        if (state.deliveryProfile) {
          state.deliveryProfile.deliveryInfo = action.payload.data.deliveryInfo;
        }
      })
      // Earnings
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
