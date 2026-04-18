import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Send, 
  User, 
  Sparkles, 
  MessageCircle, 
  BookOpen, 
  Users, 
  RotateCcw,
  Zap,
  Globe,
  Settings,
  Mic,
  MicOff,
  Trophy,
  X,
  Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { geminiService } from './services/gemini';
import { INITIAL_GREETING, Message, Proficiency } from './constants';

interface WordEntry {
  word: string;
  definition: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: INITIAL_GREETING }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [proficiency, setProficiency] = useState<Proficiency>('Intermediate');
  const [showSettings, setShowSettings] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showVocabLab, setShowVocabLab] = useState(false);
  const [vocabList, setVocabList] = useState<WordEntry[]>([]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Function to extract words from AI responses (simple heuristic)
  const extractWords = (text: string) => {
    // Look for lines like "Word: [word]" and "Definition: [def]"
    const wordMatch = text.match(/Word:\s?(\w+)/i);
    const defMatch = text.match(/Definition:\s?(.+)/i);
    
    if (wordMatch && defMatch) {
      const newWord = { 
        word: wordMatch[1], 
        definition: defMatch[1].split('.')[0] 
      };
      
      setVocabList(prev => {
        if (prev.some(w => w.word.toLowerCase() === newWord.word.toLowerCase())) return prev;
        return [...prev, newWord];
      });
    }
  };

  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.role === 'model') {
       extractWords(lastMessage.text);
    }
  }, [messages]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => prev + (prev.length > 0 ? ' ' : '') + transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      if (!recognitionRef.current) {
        alert("Speech recognition is not supported in this browser.");
        return;
      }
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error('Failed to start recognition:', err);
      }
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', text: input.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const chatHistory = newMessages.slice(-10); // Keep last 10 messages for context
      const aiResponse = await geminiService.generateResponse(chatHistory, proficiency);
      setMessages(prev => [...prev, { role: 'model', text: aiResponse }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', text: "I'm sorry, I had a little hiccup. Could you try saying that again?" }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (text: string) => {
    setInput(text);
    // Auto-send after a small delay to feel natural
    setTimeout(() => {
       const userMessage: Message = { role: 'user', text };
       setMessages(prev => [...prev, userMessage]);
       setInput('');
       setIsLoading(true);
       geminiService.generateResponse([...messages, userMessage].slice(-10), proficiency)
         .then(res => setMessages(prev => [...prev, { role: 'model', text: res }]))
         .finally(() => setIsLoading(false));
    }, 100);
  };

  const resetChat = () => {
    setMessages([{ role: 'model', text: INITIAL_GREETING }]);
  };

  return (
    <div className="flex flex-col h-screen bg-bg">
      {/* Header */}
      <header className="bg-bg border-b border-border px-8 py-6 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center">
              <Sparkles className="text-accent w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-serif italic text-accent leading-tight tracking-[0.05em]">ZENTALX AI</h1>
              <p className="text-[10px] font-medium text-text-secondary uppercase tracking-[0.2em] mt-1">Refined English Partner</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
             <button 
              onClick={() => setShowVocabLab(!showVocabLab)}
              className="text-text-secondary hover:text-accent transition-colors flex items-center gap-2 text-[11px] uppercase tracking-widest font-medium relative"
            >
              <Trophy className={`w-4 h-4 ${vocabList.length > 0 ? 'text-accent' : ''}`} />
              <span className="hidden sm:inline">Vocab Lab</span>
              {vocabList.length > 0 && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-accent text-black text-[8px] flex items-center justify-center rounded-full font-bold">
                  {vocabList.length}
                </span>
              )}
            </button>
             <button 
              onClick={() => setShowSettings(!showSettings)}
              className="text-text-secondary hover:text-accent transition-colors flex items-center gap-2 text-[11px] uppercase tracking-widest font-medium"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Settings</span>
            </button>
            <button 
              onClick={resetChat}
              className="text-text-secondary hover:text-accent transition-colors flex items-center gap-2 text-[11px] uppercase tracking-widest font-medium"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* Vocabulary Lab Panel */}
      <AnimatePresence>
        {showVocabLab && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowVocabLab(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 transition-all"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="fixed right-0 top-0 bottom-0 w-full sm:w-[400px] bg-surface border-l border-border z-50 p-8 shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between mb-10">
                <div className="flex items-center gap-3">
                  <Trophy className="text-accent w-6 h-6" />
                  <h2 className="text-xl font-serif italic text-accent uppercase tracking-widest">Vocabulary Lab</h2>
                </div>
                <button 
                  onClick={() => setShowVocabLab(false)}
                  className="p-2 text-text-secondary hover:text-text-primary transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {vocabList.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
                  <BookOpen className="w-12 h-12 text-border" />
                  <p className="text-sm text-text-secondary uppercase tracking-[0.2em] font-medium leading-relaxed">
                    Your collection is empty.<br/>Learn new words in the synth to see them here.
                  </p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto pr-4 -mr-4 scrollbar-hide space-y-6">
                  {vocabList.map((entry, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.1 }}
                      className="group bg-bg border border-border p-6 rounded-[2px] hover:border-accent transition-all cursor-pointer relative"
                      onClick={() => {
                        handleQuickAction(`Let's do a quick quiz on the word: ${entry.word}`);
                        setShowVocabLab(false);
                      }}
                    >
                       <div className="flex items-center justify-between mb-3 border-b border-border pb-3 group-hover:border-accent/40">
                         <h3 className="text-lg font-serif italic text-text-primary uppercase tracking-widest">{entry.word}</h3>
                         <div className="flex items-center gap-2 text-[10px] text-accent uppercase tracking-widest font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                           <span>Start Quiz</span>
                           <Plus className="w-3 h-3" />
                         </div>
                       </div>
                       <p className="text-xs text-text-secondary normal-case leading-relaxed font-sans">{entry.definition}</p>
                    </motion.div>
                  ))}
                </div>
              )}

              <footer className="mt-8 pt-8 border-t border-border">
                <p className="text-[10px] uppercase tracking-[0.2em] text-text-secondary font-bold text-center">
                  Words identified through AI synthesis
                </p>
              </footer>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Settings Modal Bar */}
      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-surface border-b border-border overflow-hidden"
          >
            <div className="max-w-5xl mx-auto px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-6">
               <div className="flex items-center gap-3 text-xs font-medium text-text-secondary uppercase tracking-widest">
                  <Globe className="w-4 h-4 text-accent" />
                  <span>Proficiency Scale</span>
               </div>
               <div className="flex bg-bg border border-border p-1 rounded-[2px] w-full sm:w-auto">
                 {(['Beginner', 'Intermediate', 'Advanced'] as Proficiency[]).map((level) => (
                   <button
                    key={level}
                    onClick={() => {
                      setProficiency(level);
                      setMessages(prev => [...prev, { role: 'model', text: `Synthesis adjusted. Scaling focus to ${level} profile. Ready for continuation.` }]);
                      setShowSettings(false);
                    }}
                    className={`flex-1 px-6 py-2 rounded-[2px] text-[10px] uppercase font-bold tracking-widest transition-all ${
                      proficiency === level 
                      ? 'bg-accent text-black' 
                      : 'text-text-secondary hover:text-text-primary'
                    }`}
                   >
                     {level}
                   </button>
                 ))}
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <main className="flex-1 overflow-y-auto scrollbar-hide px-8 py-10">
        <div className="max-w-5xl mx-auto space-y-10">
          <AnimatePresence initial={false}>
            {messages.map((message, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex flex-col gap-2 max-w-[90%] sm:max-w-[80%] ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-text-secondary font-bold">
                      {message.role === 'user' ? 'Practitioner' : 'AI Synthesis'}
                    </span>
                  </div>
                  
                  <div className={`px-6 py-5 rounded-[4px] border transition-all ${
                    message.role === 'user' 
                    ? 'bg-bg border-border text-text-primary font-sans' 
                    : 'bg-surface border-border text-text-primary font-serif italic text-lg shadow-2xl'
                  }`}>
                    <p className="whitespace-pre-wrap leading-relaxed">
                      {message.text}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {isLoading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="flex flex-col gap-2 items-start">
                <span className="text-[10px] uppercase tracking-[0.2em] text-accent font-bold animate-pulse">Processing Synthesis...</span>
                <div className="bg-surface border border-border px-6 py-4 rounded-[4px] flex gap-2 items-center">
                  <div className="w-1 h-1 bg-accent rounded-full animate-ping" />
                  <div className="w-1 h-1 bg-accent rounded-full animate-ping [animation-delay:0.2s]" />
                  <div className="w-1 h-1 bg-accent rounded-full animate-ping [animation-delay:0.4s]" />
                </div>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Footer / Input Area */}
      <footer className="bg-surface border-t border-border pt-6 pb-10 px-8">
        <div className="max-w-5xl mx-auto space-y-8">
          
          {/* Quick Actions */}
          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
            {[
              { text: "Restaurant Roleplay", icon: <Users className="w-3.5 h-3.5" />, query: "Can we do a roleplay? I want to practice ordering food at a restaurant." },
              { text: "Vocab Quiz", icon: <BookOpen className="w-3.5 h-3.5" />, query: "Could you give me a short vocabulary quiz?" },
              { text: "Phrasal Verbs", icon: <Zap className="w-3.5 h-3.5" />, query: "Let's practice some common phrasal verbs." },
              { text: "Grammar Analysis", icon: <MessageCircle className="w-3.5 h-3.5" />, query: "Can you explain the difference between 'been to' and 'gone to'?" },
            ].map((action, i) => (
              <button 
                key={i}
                onClick={() => handleQuickAction(action.query)}
                className="flex-shrink-0 flex items-center gap-2 px-4 py-2 border border-border hover:border-accent hover:text-accent bg-bg text-text-secondary rounded-[2px] text-[10px] font-bold uppercase tracking-widest transition-all"
              >
                {action.icon}
                {action.text}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form 
            onSubmit={handleSend}
            className="flex items-center gap-4"
          >
            <div className="flex-1 relative flex items-center">
              <button
                type="button"
                onClick={toggleListening}
                className={`absolute left-4 z-10 p-2 rounded-full transition-all ${
                  isListening 
                  ? 'bg-accent/10 text-accent animate-pulse' 
                  : 'text-text-secondary hover:text-accent'
                }`}
                title={isListening ? "Stop Listening" : "Start Voice Input"}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isListening ? "LISTENING..." : "PROMPT INPUT SOURCE..."}
                className={`w-full bg-bg border border-border rounded-[2px] py-4 pr-6 pl-14 text-xs uppercase tracking-widest text-text-primary focus:border-accent outline-none transition-all placeholder:text-border ${
                  isListening ? 'border-accent shadow-[0_0_15px_rgba(197,160,89,0.2)]' : ''
                }`}
                disabled={isLoading}
              />
            </div>
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className={`cta-btn px-10 py-4 h-full flex items-center gap-2 group ${
                !input.trim() || isLoading ? 'opacity-30 cursor-not-allowed grayscale' : ''
              }`}
            >
              <span className="font-bold">Dispatch</span>
              <Send className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </form>
          
          <div className="flex justify-between items-center text-[9px] uppercase tracking-[0.3em] text-text-secondary font-bold">
            <span>High Fidelity Synthesis</span>
            <span>v2.1.0 // ZENTALX</span>
            <span>Refined Excellence</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

