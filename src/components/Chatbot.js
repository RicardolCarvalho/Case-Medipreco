import React, { useState, useRef, useEffect } from 'react';
import Message from './Message';
import ChatInput from './ChatInput';
import WelcomeMessage from './WelcomeMessage';
import { sendMessage } from '../services/chatService';
import './Chatbot.css';

const Chatbot = () => {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [prefillText, setPrefillText] = useState('');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectQuestion = (question) => {
    // set the prefill text which will be forwarded to ChatInput
    setPrefillText(question);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (messageText) => {
    if (!messageText.trim()) return;

    const userMessage = {
      id: Date.now(),
      text: messageText,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const botResponse = await sendMessage(messageText);
      const botMessage = {
        id: Date.now() + 1,
        text: botResponse,
        sender: 'bot',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        text: 'Desculpe, ocorreu um erro. Tente novamente em alguns instantes.',
        sender: 'bot',
        timestamp: new Date(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="chatbot-container">
      <div className="chatbot-box">
        <div className="chatbot-header">
          <h2>Como posso te ajudar hoje?</h2>
        </div>
        
        <div className="chatbot-messages">
          {messages.length === 0 ? (
            <WelcomeMessage onSelectQuestion={handleSelectQuestion} />
          ) : (
            messages.map((message) => (
              <Message key={message.id} message={message} />
            ))
          )}
          
          {isLoading && (
            <div className="chatbot-loading">
              <div className="chatbot-loading-bubble">
                <div className="chatbot-loading-dots">
                  <div className="chatbot-loading-dot"></div>
                  <div className="chatbot-loading-dot"></div>
                  <div className="chatbot-loading-dot"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        
        <ChatInput onSendMessage={handleSendMessage} disabled={isLoading} prefillText={prefillText} />
      </div>
    </div>
  );
};

export default Chatbot;
