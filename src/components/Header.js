import React, { useEffect, useState } from 'react';
import './Header.css';
import logo from '../unnamed.webp';
import axios from 'axios';

const apiBase = (process.env.REACT_APP_API_URL || 'http://localhost:3001/api').replace(/\/api\/?$/i, '');
const healthUrl = `${apiBase}/health`;

export default function Header() {
  const [online, setOnline] = useState(null);
  useEffect(() => {
    let mounted = true;
    const check = async () => {
      try { await axios.get(healthUrl, { timeout: 3000 }); mounted && setOnline(true); }
      catch { mounted && setOnline(false); }
    };
    check();
    const id = setInterval(check, 10000);
    return () => { mounted = false; clearInterval(id); };
  }, []);

  const dot = online === null ? 'status-dot checking' : online ? 'status-dot online' : 'status-dot offline';
  const label = online === null ? 'Checking...' : online ? 'Online' : 'Offline';

  return (
    <header className="header">
      <div className="header-container">
        <div className="header-left">
          <div className="header-logo"><img src={logo} alt="Medipreço Logo" className="header-logo-img" /></div>
          <div>
            <h1 className="header-title">Medipreço Chatbot</h1>
            <p className="header-subtitle">Assistente Virtual com IA</p>
          </div>
        </div>
        <div className="header-status">
          <div className={dot}></div>
          <span>{label}</span>
        </div>
      </div>
    </header>
  );
}
