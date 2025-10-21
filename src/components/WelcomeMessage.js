import React from 'react';
import './WelcomeMessage.css';

const WelcomeMessage = ({ onSelectQuestion }) => {
  const quickQuestions = [
    "Quais planos a Medipreço oferece?",
    "Em quais cidades vocês atuam?",
    "Como faço para comprar com desconto?"
  ];

  return (
    <div className="welcome-container">
      <h3 className="welcome-title">
        Bem-vindo à Medipreço
      </h3>
      <p className="welcome-text">
        Eu sou o assistente virtual da Medipreço! Estou aqui para te ajudar com tudo sobre nossos planos de medicamentos, 
        telemedicina e clube de descontos. Pode perguntar à vontade! Como posso te ajudar hoje?
      </p>
      
      <p className="welcome-questions-title">Perguntas frequentes:</p>
      <div className="welcome-questions">
        {quickQuestions.map((question, index) => (
          <button
            key={index}
            className="welcome-question-btn"
            onClick={() => onSelectQuestion && onSelectQuestion(question)}
            type="button"
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  );
};

export default WelcomeMessage;
