import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{
          padding: '40px', fontFamily: 'monospace', background: '#1e1b4b',
          color: '#f87171', minHeight: '100vh', whiteSpace: 'pre-wrap', fontSize: '14px'
        }}>
          <h1 style={{color:'#fb7185', fontSize:'20px', marginBottom:'16px'}}>
            Error en la aplicacion
          </h1>
          <strong>{this.state.error.toString()}</strong>
          <pre style={{marginTop:'16px', color:'#94a3b8', fontSize:'12px'}}>
            {this.state.error.stack}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
