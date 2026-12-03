import React, { useState, useRef, useEffect } from "react";

import {
  createAIChat,
  getAIByConversationId,
} from "@/services/aiService";

import {
  Sparkles,
  Send,
  Plus,
  BedDouble,
  CalendarCheck,
  ClipboardList,
  BarChart3,
  Bot,
  User,
} from 'lucide-react';

const SUGGESTION_CARDS = [
  {
    id: 'rooms',
    title: 'Room Management',
    subtitle: 'Help me manage hotel rooms.',
    prompt: 'Show me a summary of current room occupancy, vacant suites, and rooms pending housekeeping.',
    icon: BedDouble,
  },
  {
    id: 'reservations',
    title: 'Reservations',
    subtitle: 'Find information about reservations.',
    prompt: 'What are the upcoming check-ins and check-outs scheduled for today?',
    icon: CalendarCheck,
  },
  {
    id: 'operations',
    title: 'Hotel Operations',
    subtitle: 'Help with daily hotel operations.',
    prompt: 'List any urgent maintenance tickets or active guest room service requests.',
    icon: ClipboardList,
  },
  {
    id: 'reports',
    title: 'Reports & Insights',
    subtitle: 'Give me insights about hotel performance.',
    prompt: 'Provide a quick performance overview of this week’s occupancy rate and revenue trends.',
    icon: BarChart3,
  },
];

// const getMockResponse = (userText) => {
//   const query = userText.toLowerCase();

//   if (query.includes('room') || query.includes('occupancy') || query.includes('housekeeping')) {
//     return `Here is the current room status overview:\n\n• Occupied: 78 rooms (82% occupancy)\n• Available & Clean: 12 rooms (8 Deluxe, 4 Executive Suites)\n• Pending Housekeeping: 5 rooms (Priority turnover for 2:00 PM check-ins)\n\nWould you like me to prioritize housekeeping for the Executive Suites first?`;
//   }

//   if (query.includes('reservation') || query.includes('check-in') || query.includes('check-out')) {
//     return `Today's Reservation Schedule:\n\n• Expected Check-ins: 14 guests (4 VIP arrivals)\n• Completed Check-ins: 6 guests\n• Expected Check-outs: 11 guests (2 late check-out requests approved until 1:00 PM)\n\nAll pre-arrival room assignments have been verified.`;
//   }

//   if (query.includes('operation') || query.includes('maintenance') || query.includes('service')) {
//     return `Active Daily Operations Summary:\n\n• Maintenance: 2 open tickets (HVAC filter check in Room 304, smart lock battery in Room 512)\n• Food & Dining: 3 active in-room dining orders currently in preparation\n• Front Desk: Peak check-in traffic expected between 2:00 PM and 4:30 PM\n\nLet me know if you want to assign a technician to Room 304.`;
//   }

//   if (query.includes('report') || query.includes('insight') || query.includes('performance') || query.includes('revenue')) {
//     return `Weekly Hotel Performance Insights:\n\n• Average Occupancy Rate: 84.5% (+4.2% vs. last week)\n• Average Daily Rate (ADR): $185.00\n• Top Performing Category: Executive King Suites (94% booked)\n\nWeekend bookings are trending high; consider adjusting dynamic rates for remaining Deluxe rooms.`;
//   }

//   return `I have noted your request regarding "${userText}".\n\nOnce connected to your live hotel database, I can pull real-time records, update room statuses, or generate custom operational summaries directly from this workspace. How else can I assist with your shift today?`;
// };

const formatTime = (date) => {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const AI = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const [conversationId, setConversationId] = useState(
    () => Number(localStorage.getItem('activeAIConversation')) || null
  );

  const [isLoadingHistory, setIsLoadingHistory] = useState(true);


  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };


  useEffect(() => {
    const loadConversation = async () => {
      if (!conversationId) {
        setIsLoadingHistory(false);
        return;
      }

      try {
        const response = await getAIByConversationId(conversationId);
        const data = response.data;

        setMessages(
          (data.messages || []).map((msg) => ({
            id: msg.messageId,
            sender:
              msg.senderType.toLowerCase() === "user"
                ? "user"
                : "ai",
            text: msg.messageContent,
            timestamp: formatTime(new Date(msg.createdAt)),
          }))
        );
      } catch (error) {
        console.error("Conversation Loading Error:", error);

        localStorage.removeItem("activeAIConversation");
        setConversationId(null);
        setMessages([]);
      } finally {
        setIsLoadingHistory(false);
      }
    };

    loadConversation();
  }, []);


  // When your POST request succeeds, save the returned conversation ID:
  //   const data = await response.json();

  // setConversationId(data.conversationId);

  // localStorage.setItem(
  //     'activeAIConversation',
  //     data.conversationId.toString()
  // );
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isTyping]);


  // useEffect(() => {
  //   scrollToBottom();
  // }, [messages, isTyping]);

  // Auto-resize textarea height cleanly
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
  }, [input]);

  
const handleSendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();

    if (!trimmed || isTyping) return;

    const userMessage = {
        id: Date.now().toString(),
        sender: "user",
        text: trimmed,
        timestamp: formatTime(new Date()),
    };

    // Display user's message immediately
    setMessages((prev) => [...prev, userMessage]);

    setInput("");
    setIsTyping(true);

    if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
    }

    try {
        // Call your actual ASP.NET Core API
        const response = await createAIChat({
            conversationId: conversationId || null,
            promptKey: "DEFAULT",
            message: trimmed,
        });

        const data = response.data;

        // Save conversation ID for future messages
        setConversationId(data.conversationId);

        localStorage.setItem(
            "activeAIConversation",
            String(data.conversationId)
        );

        // Display Groq's actual response
        const aiMessage = {
            id: data.assistantMessageId,
            sender: "ai",
            text: data.reply,
            timestamp: formatTime(
                data.createdAt ? new Date(data.createdAt) : new Date()
            ),
        };

        setMessages((prev) => [...prev, aiMessage]);

    } catch (error) {
        console.error("AI message error:", error);

        const errorMessage =
            error.response?.data?.detail ||
            error.response?.data?.message ||
            error.response?.data?.title ||
            "Unable to get a response from the AI. Please try again.";

        setMessages((prev) => [
            ...prev,
            {
                id: `error-${Date.now()}`,
                sender: "ai",
                text:
                    typeof errorMessage === "string"
                        ? errorMessage
                        : "Something went wrong while communicating with the AI.",
                timestamp: formatTime(new Date()),
            },
        ]);

    } finally {
        setIsTyping(false);
    }
};


  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setInput("");
    setConversationId(null);

    localStorage.removeItem("activeAIConversation");

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.focus();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] w-full bg-[#171717] text-gray-100 overflow-hidden">
      {/* 1. Minimal Chat Header */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-neutral-800 bg-[#171717] shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#ff6b00]/15 border border-[#ff6b00]/30 text-[#ff6b00]">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-semibold text-white tracking-tight">
              Hotel AI Assistant
            </h1>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="text-xs text-gray-400">Online &amp; Ready</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-200 bg-[#222222] hover:bg-[#292929] border border-neutral-700/80 hover:border-neutral-600 rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#ff6b00]" />
          <span>New Chat</span>
        </button>
      </header>

      {/* 2 & 3. Main Scrollable Workspace (Welcome Screen OR Conversation Area) */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6">
        {isLoadingHistory ? (
          <div className="flex items-center justify-center min-h-full">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <span className="w-2 h-2 rounded-full bg-[#ff6b00] animate-pulse" />
              Loading conversation...
            </div>
          </div>
        ) : messages.length === 0 ? (
          /* Welcome Screen */
          <div className="flex flex-col items-center justify-center min-h-full max-w-3xl mx-auto py-8">
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-[#ff6b00]/15 border border-[#ff6b00]/30 text-[#ff6b00] mb-5">
              <Sparkles className="w-7 h-7" />
            </div>

            <h2 className="text-2xl sm:text-3xl font-semibold text-white text-center tracking-tight">
              How can I help you today?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-gray-400 text-center max-w-md">
              Your intelligent assistant for hotel management.
            </p>

            {/* Four Clickable Suggestion Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 w-full mt-8">
              {SUGGESTION_CARDS.map((card) => {
                const IconComponent = card.icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handleSendMessage(card.prompt)}
                    className="group flex items-start gap-3.5 p-4 text-left bg-[#222222] hover:bg-[#292929] border border-neutral-800 hover:border-[#ff6b00]/50 rounded-xl transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#171717] border border-neutral-800 text-[#ff6b00] shrink-0 group-hover:border-[#ff6b00]/40 transition-colors">
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-medium text-white group-hover:text-[#ff6b00] transition-colors">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-xs text-gray-400 line-clamp-2">
                        {card.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Chat Conversation Area */
          <div className="max-w-3xl mx-auto py-6 space-y-6">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'
                    }`}
                >
                  {/* AI Avatar */}
                  {!isUser && (
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#ff6b00]/15 border border-[#ff6b00]/30 text-[#ff6b00] shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  {/* Message Bubble */}
                  <div
                    className={`flex flex-col max-w-[82%] sm:max-w-[75%] ${isUser ? 'items-end' : 'items-start'
                      }`}
                  >
                    <div
                      className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${isUser
                        ? 'bg-[#292929] text-white border border-neutral-700/70 rounded-tr-sm'
                        : 'bg-[#222222] text-gray-100 border border-neutral-800 rounded-tl-sm'
                        }`}
                    >
                      {msg.text}
                    </div>
                    <span className="mt-1.5 px-1 text-[11px] text-gray-500">
                      {isUser ? 'You' : 'Hotel AI'} • {msg.timestamp}
                    </span>
                  </div>

                  {/* User Avatar */}
                  {isUser && (
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#292929] border border-neutral-700 text-gray-300 shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Typing / Loading Indicator */}
            {isTyping && (
              <div className="flex items-start gap-3 justify-start">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#ff6b00]/15 border border-[#ff6b00]/30 text-[#ff6b00] shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="px-4 py-3.5 rounded-2xl rounded-tl-sm bg-[#222222] border border-neutral-800">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#ff6b00] animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-2 h-2 rounded-full bg-[#ff6b00] animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-2 h-2 rounded-full bg-[#ff6b00] animate-bounce"></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* 4. Bottom Composer / Message Input Area */}
      <div className="px-4 sm:px-6 pt-2 pb-4 bg-[#171717] shrink-0">
        <div className="max-w-3xl mx-auto">
          <div className="relative flex items-end gap-2 p-2 bg-[#222222] border border-neutral-700/80 focus-within:border-[#ff6b00]/70 rounded-2xl transition-colors">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your hotel..."
              className="w-full max-h-40 px-2.5 py-2 bg-transparent text-sm text-white placeholder-gray-400 resize-none focus:outline-none leading-relaxed"
            />
            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
              className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#ff6b00] hover:bg-[#e66000] disabled:bg-neutral-700 disabled:text-gray-500 text-white shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-2 text-center text-[11px] text-gray-500">
            AI can make mistakes. Verify important hotel information.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AI;