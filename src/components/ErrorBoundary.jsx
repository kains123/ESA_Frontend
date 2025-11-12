import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props){ super(props); this.state = { error: null, info: null }; }
  static getDerivedStateFromError(error){ return { error }; }
  componentDidCatch(error, info){ this.setState({ info }); }
  render(){
    if (!this.state.error) return this.props.children;
    return (
      <div style={{padding:16, background:'#7f1d1d', color:'#000', borderRadius:8}}>
        <h2>Rendering error</h2>
        <pre style={{whiteSpace:'pre-wrap'}}>{String(this.state.error)}</pre>
        {this.state.info?.componentStack && (
          <pre style={{whiteSpace:'pre-wrap'}}>{this.state.info.componentStack}</pre>
        )}
      </div>
    );
  }
}
