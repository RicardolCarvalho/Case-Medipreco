import React from 'react';
import './Header.css';
import logo from '../unnamed.webp';

const Header = () => {
  return (
    <header className="header">
      <div className="header-container">
        <div className="header-left">
          <div className="header-logo">
            <img src={logo} alt="Medipreço Logo" className="header-logo-img" />
          </div>
          <div>
            <h1 className="header-title">Medipreço Chatbot</h1>
            <p className="header-subtitle">Assistente Virtual com IA</p>
          </div>
        </div>
        <div className="header-status">
          <div className="status-dot"></div>
          <span>Online</span>
        </div>
      </div>
    </header>
  );
};

export default Header;
