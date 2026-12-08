import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL;

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  // Toggle between login and register forms
  const [isRegister, setIsRegister] = useState(false);

  const [form, setForm] = useState({ name:'', email:'', password:'', phone:'' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const res = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(Array.isArray(data.message) ? data.message.join(', ') : data.message);
        return;
      }
      if (isRegister) {
        setIsRegister(false); // switch to login after register
      } else {
        login(data.user, data.token);
        navigate(data.user.role === 'doctor' ? '/doctor' : '/my-appointments');
      }
    } catch (err) {
      setError('Network error. Is the server running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h2>{isRegister ? 'Register' : 'Login'}</h2>
        {error && <p style={styles.error}>{error}</p>}
        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <input style={styles.input} name="name" placeholder="Full Name" value={form.name} onChange={handleChange} required />
              <input style={styles.input} name="phone" placeholder="Phone (10 digits)" value={form.phone} onChange={handleChange} />
            </>
          )}
          <input style={styles.input} name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required />
          <input style={styles.input} name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />
          <button style={styles.btn} type="submit" disabled={loading}>
            {loading ? 'Please wait…' : (isRegister ? 'Register' : 'Login')}
          </button>
        </form>
        <p style={{ marginTop:'12px', fontSize:'0.9rem' }}>
          {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          <span style={styles.toggle} onClick={() => { setIsRegister(!isRegister); setError(''); }}>
            {isRegister ? 'Login' : 'Register'}
          </span>
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: { display:'flex', justifyContent:'center', alignItems:'center', minHeight:'80vh' },
  card:      { border:'1px solid #ddd', borderRadius:'8px', padding:'32px', width:'340px', background:'#fff', boxShadow:'0 2px 8px rgba(0,0,0,0.1)' },
  input:     { display:'block', width:'100%', marginBottom:'12px', padding:'8px', borderRadius:'4px', border:'1px solid #ccc', boxSizing:'border-box' },
  btn:       { width:'100%', padding:'10px', background:'#1a73e8', color:'#fff', border:'none', borderRadius:'4px', cursor:'pointer' },
  error:     { color:'red', marginBottom:'10px', fontSize:'0.9rem' },
  toggle:    { color:'#1a73e8', cursor:'pointer', textDecoration:'underline' },
};

export default LoginPage;
