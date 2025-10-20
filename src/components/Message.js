import React from 'react';
import './Message.css';

const Message = ({ message }) => {
  const isUser = message.sender === 'user';
  const isError = message.isError;

  return (
    <div className={`message ${isUser ? 'message-user' : 'message-bot'}`}>
      <div className={`message-bubble ${
        isUser 
          ? 'message-bubble-user' 
          : isError 
            ? 'message-bubble-error'
            : 'message-bubble-bot'
      }`}>
        <p className="message-text">{message.text}</p>
        <p className={`message-time ${
          isUser ? 'message-time-user' : isError ? 'message-time-error' : 'message-time-bot'
        }`}>
          {message.timestamp.toLocaleTimeString('pt-BR', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </p>
      </div>
    </div>
  );
};

export default Message;
