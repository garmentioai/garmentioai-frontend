import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  getAllConversations, 
  getConversationById, 
  createConversation, 
  sendMessageToConversation,
  streamAssistant,
  deleteConversationById,
  updateConversationById
} from '../services/api';
import { useAuth } from './AuthContext';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  created_at?: string;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
  name?: string;
  created_at?: string;
}

interface ChatContextType {
  chats: Chat[];
  activeChat: Chat | null;
  createChat: () => string;
  selectChat: (chatId: string) => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  deleteChat: (chatId: string) => Promise<void>;
  renameChat: (chatId: string, newName: string) => Promise<void>;
  isTyping: boolean;
  loading: boolean;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState<Chat | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  // Load all conversations when user logs in
  useEffect(() => {
    if (user) {
      loadConversations();
    } else {
      setChats([]);
      setActiveChat(null);
    }
  }, [user]);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const result = await getAllConversations();
      if (result.success && result.data) {
        const formattedChats: Chat[] = result.data.map((thread: any) => ({
          id: thread.id,
          title: thread.name || 'New conversation',
          name: thread.name,
          messages: [],
          createdAt: new Date(thread.created_at),
          updatedAt: new Date(thread.created_at),
          created_at: thread.created_at,
        }));
        setChats(formattedChats);
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const createChat = (): string => {
    const newChatId = `temp-${Date.now()}`;
    const newChat: Chat = {
      id: newChatId,
      title: 'New conversation',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setChats(prev => [newChat, ...prev]);
    setActiveChat(newChat);
    return newChatId;
  };

  const selectChat = async (chatId: string) => {
    try {
      // Check if chat is already loaded with messages
      const existingChat = chats.find(c => c.id === chatId);
      if (existingChat && existingChat.messages.length > 0) {
        setActiveChat(existingChat);
        return;
      }

      // Load messages for this chat
      const result = await getConversationById(chatId);
      if (result.success && result.data) {
        const messages: Message[] = result.data.map((msg: any) => ({
          id: msg.id,
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
          timestamp: new Date(msg.created_at),
          created_at: msg.created_at,
        }));

        const updatedChat: Chat = {
          ...existingChat!,
          messages,
        };

        setActiveChat(updatedChat);
        setChats(prev => prev.map(c => c.id === chatId ? updatedChat : c));
      }
    } catch (error) {
      console.error('Error loading chat:', error);
    }
  };

  const sendMessage = async (content: string) => {
    try {
      let threadId = activeChat?.id;
      let isNewThread = false;
      let currentChat = activeChat;

      // Create new thread if needed
      if (!activeChat || activeChat.id.startsWith('temp-')) {
        try {
          const result = await createConversation(content);
          
          // Handle Supabase response structure: result.data contains the actual thread
          const threadData = result?.data || result;
          
          if (threadData && threadData.id) {
            threadId = threadData.id;
            isNewThread = true;

            const chatTitle = threadData.name || content.slice(0, 50);
            const newChat: Chat = {
              id: threadId,
              title: chatTitle,
              name: chatTitle,
              messages: [],
              createdAt: new Date(),
              updatedAt: new Date(),
            };

            // Store the new chat reference for immediate use
            currentChat = newChat;

            setActiveChat(newChat);
            setChats(prev => {
              // Remove temp chat if it exists
              const filtered = prev.filter(c => !c.id.startsWith('temp-'));
              return [newChat, ...filtered];
            });
          } else {
            throw new Error('Failed to create conversation');
          }
        } catch (error: any) {
          // Handle subscription errors - don't throw, just display error message
          let errorMsg = error.message || 'Failed to create conversation';
          
          if (errorMsg.includes('subscription required') || 
              errorMsg.includes('403') || 
              errorMsg.includes('trial has expired') || 
              errorMsg.includes('subscription')) {
            errorMsg = 'Active subscription required. Please subscribe to continue.';
          }
          
          // Create a temporary chat to show the error
          const tempErrorChat: Chat = {
            id: `temp-${Date.now()}`,
            title: 'New conversation',
            messages: [{
              id: `error-${Date.now()}`,
              role: 'assistant',
              content: `❌ Error: ${errorMsg}`,
              timestamp: new Date(),
            }],
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          
          setActiveChat(tempErrorChat);
          setChats(prev => {
            const filtered = prev.filter(c => !c.id.startsWith('temp-'));
            return [tempErrorChat, ...filtered];
          });
          
          // Don't continue with message sending
          return;
        }
      }

      if (!threadId || !currentChat) return;

      // Add user message to UI
      const userMessage: Message = {
        id: `temp-user-${Date.now()}`,
        role: 'user',
        content,
        timestamp: new Date(),
      };

      const updatedChatWithUser = {
        ...currentChat,
        id: threadId,
        messages: [...currentChat.messages, userMessage],
        updatedAt: new Date(),
      };

      setActiveChat(updatedChatWithUser);
      setChats(prev => prev.map(c => c.id === threadId ? updatedChatWithUser : c));

      // Send message to backend
      console.log('Sending message to backend, threadId:', threadId);
      await sendMessageToConversation(threadId, content);
      console.log('Message sent successfully');

      // Start streaming assistant response
      setIsTyping(true);
      let assistantContent = '';
      const assistantMessageId = `temp-assistant-${Date.now()}`;

      console.log('Starting stream for threadId:', threadId);
      const cleanup = await streamAssistant(
        threadId,
        (chunk: string) => {
          // Update handler - append each chunk to build the full message
          assistantContent += chunk;
          
          const assistantMessage: Message = {
            id: assistantMessageId,
            role: 'assistant',
            content: assistantContent,
            timestamp: new Date(),
          };

          const updatedChatWithAssistant = {
            ...updatedChatWithUser,
            messages: [...updatedChatWithUser.messages, assistantMessage],
          };

          setActiveChat(updatedChatWithAssistant);
          setChats(prev => prev.map(c => c.id === threadId ? updatedChatWithAssistant : c));
        },
        () => {
          // Done handler
          setIsTyping(false);
          if (isNewThread) {
            loadConversations(); // Reload to get the actual thread data
          }
        },
        (error: any) => {
          // Error handler
          console.error('Streaming error:', error);
          setIsTyping(false);
        }
      );

      // Cleanup function can be called if needed
      return cleanup;
    } catch (error: any) {
      console.error('Error sending message:', error);
      setIsTyping(false);
      
      // Show error to user
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `❌ Error: ${error.message || 'Failed to send message. Please try again.'}`,
        timestamp: new Date(),
      };
      
      if (activeChat) {
        const updatedChat = {
          ...activeChat,
          messages: [...activeChat.messages, errorMessage],
        };
        setActiveChat(updatedChat);
        setChats(prev => prev.map(c => c.id === activeChat.id ? updatedChat : c));
      }
    }
  };

  const deleteChat = async (chatId: string) => {
    try {
      const result = await deleteConversationById(chatId);
      if (result.success) {
        setChats(prev => prev.filter(c => c.id !== chatId));
        if (activeChat?.id === chatId) {
          setActiveChat(null);
        }
      }
    } catch (error) {
      console.error('Error deleting chat:', error);
    }
  };

  const renameChat = async (chatId: string, newName: string) => {
    try {
      const result = await updateConversationById(chatId, newName);
      if (result.success) {
        setChats(prev => prev.map(c => 
          c.id === chatId ? { ...c, title: newName, name: newName } : c
        ));
        if (activeChat?.id === chatId) {
          setActiveChat(prev => prev ? { ...prev, title: newName, name: newName } : null);
        }
      }
    } catch (error) {
      console.error('Error renaming chat:', error);
    }
  };

  return (
    <ChatContext.Provider value={{ chats, activeChat, createChat, selectChat, sendMessage, deleteChat, renameChat, isTyping, loading }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
