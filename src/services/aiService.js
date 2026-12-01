import api from './api';

export const createAIChat = (aiData) => api.post("AI/chat", aiData);
export const getAI = () => api.get("AI");
export const getAIByConversationId = (conversationId) => api.get(`AI/conversations/${conversationId}`);



// AI conversations
// export const getAIConversations = () => api.get(); //Paginated Conversations

export const createAIConversations =(aiData) => api.post("AIConversations", aiData);

// AI Messages

export const getMessagesById = (id) => api.get(`AIMessages/${id}`);

