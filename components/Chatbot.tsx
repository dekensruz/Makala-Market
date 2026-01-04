import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage } from '../types';
import { runChatbot } from '../services/geminiService';
import { MessageCircleIcon, XIcon, SendIcon, SparklesIcon } from './icons';

const Chatbot: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(scrollToBottom, [messages]);
    
    useEffect(() => {
        if(isOpen && messages.length === 0) {
            setMessages([{
                id: 0,
                text: "Bonjour ! Je suis l'assistant de Makala Market. Comment puis-je vous aider aujourd'hui ?",
                sender: 'ai'
            }])
        }
    }, [isOpen, messages.length])

    const handleSend = async () => {
        if (input.trim() === '' || isLoading) return;
        
        const userMessage: ChatMessage = { id: Date.now(), text: input, sender: 'user' };
        const newMessages = [...messages, userMessage];
        setMessages(newMessages);
        setInput('');
        setIsLoading(true);

        try {
            const botResponseText = await runChatbot(newMessages);
            const botMessage: ChatMessage = { id: Date.now() + 1, text: botResponseText, sender: 'ai' };
            setMessages(prev => [...prev, botMessage]);
        } catch (error) {
            const errorMessage: ChatMessage = { id: Date.now() + 1, text: "Désolé, une erreur est survenue.", sender: 'ai' };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-6 right-6 bg-gradient-to-r from-orange-500 to-amber-500 text-white w-16 h-16 rounded-full shadow-2xl flex items-center justify-center transform hover:scale-110 transition-transform z-50"
                aria-label="Ouvrir le chatbot"
            >
                {isOpen ? <XIcon className="w-8 h-8"/> : <MessageCircleIcon className="w-8 h-8" />}
            </button>

            {isOpen && (
                <div className="fixed bottom-24 right-6 w-[calc(100%-3rem)] max-w-sm h-[60vh] bg-white rounded-2xl shadow-2xl flex flex-col z-50 transition-transform transform origin-bottom-right">
                    <header className="bg-gray-100 p-4 rounded-t-2xl flex justify-between items-center border-b">
                        <div className="flex items-center space-x-2">
                             <SparklesIcon className="w-6 h-6 text-orange-500"/>
                             <h2 className="font-bold text-lg text-gray-800">Assistant Makala</h2>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="text-gray-500 hover:text-gray-800">
                           <XIcon className="w-6 h-6" />
                        </button>
                    </header>
                    
                    <div className="flex-1 p-4 overflow-y-auto custom-scrollbar">
                        <div className="flex flex-col space-y-4">
                           {messages.map((msg) => (
                                <div key={msg.id} className={`flex items-end max-w-[85%] ${msg.sender === 'user' ? 'self-end' : 'self-start'}`}>
                                    <div className={`px-4 py-2 rounded-2xl ${
                                        msg.sender === 'user' ? 'bg-orange-500 text-white rounded-br-none' :
                                        msg.sender === 'ai' ? 'bg-gray-200 text-gray-800 rounded-bl-none' :
                                        'bg-teal-50 border border-teal-200 text-teal-800 text-center w-full'
                                    }`}>
                                        <p className="text-sm" dangerouslySetInnerHTML={{ __html: msg.text.replace(/\n/g, '<br />') }} />
                                    </div>
                                </div>
                           ))}
                           {isLoading && (
                               <div className="self-start flex items-end space-x-2">
                                   <div className="bg-gray-200 text-gray-800 rounded-2xl rounded-bl-none p-3">
                                       <div className="flex items-center justify-center space-x-1">
                                           <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-0"></span>
                                           <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-150"></span>
                                           <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-300"></span>
                                       </div>
                                   </div>
                               </div>
                           )}
                           <div ref={messagesEndRef} />
                        </div>
                    </div>

                    <footer className="p-3 border-t bg-white rounded-b-2xl">
                        <div className="flex items-center space-x-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                                placeholder="Posez une question..."
                                className="w-full px-4 py-2 bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-orange-400"
                                disabled={isLoading}
                            />
                            <button onClick={handleSend} disabled={isLoading} className="bg-orange-500 text-white p-3 rounded-full hover:bg-orange-600 disabled:bg-gray-300 transition-colors">
                                <SendIcon className="w-5 h-5"/>
                            </button>
                        </div>
                    </footer>
                </div>
            )}
        </>
    );
};

export default Chatbot;