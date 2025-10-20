import React from 'react';
import Chatbot from './components/Chatbot';
import Header from './components/Header';
import './App.css';

function App() {
  return (
    <div className="App">
      <Header />
      <main className="flex-1 flex justify-center items-center p-4">
        <Chatbot />
      </main>
    </div>
  );
}

export default App;
