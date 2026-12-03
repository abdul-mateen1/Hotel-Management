import api from './api';

export const createAIChat = (aiData) => api.post("AI/chat", aiData);

//paginated ai responses
export const getAI = (pageNumber = 1 , pageSize = 20) => 
    api.get("AI", {
        params: {
            pageNumber, 
            pageSize
        }
    });

export const getAIByConversationId = (conversationId) => api.get(`AI/conversations/${conversationId}`);



// AI conversations
// export const getAIConversations = () => api.get(); //Paginated Conversations

export const createAIConversations =(aiData) => api.post("AIConversations", aiData);

// AI Messages

export const getMessagesById = (id) => api.get(`AIMessages/${id}`);

