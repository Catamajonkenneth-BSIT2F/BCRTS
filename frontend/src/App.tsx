import React, { useState, useEffect, useRef } from 'react';
import { User, DocumentType, DocumentRequest, NotificationItem } from './types';
import {
  getToken,
  setToken,
  removeToken,
  loginApi,
  registerApi,
  getProfileApi,
  getUsersApi,
  createUserApi,
  updateUserApi,
  deleteUserApi,
  getDocumentTypesApi,
  createDocumentTypeApi,
  updateDocumentTypeApi,
  deleteDocumentTypeApi,
  getDocumentRequestsApi,
  createDocumentRequestApi,
  updateDocumentRequestStatusApi,
  deleteDocumentRequestApi,
  getNotificationsApi,
  updateNotificationApi,
} from './services/api';
import {
  FileText,
  Plus,
  ShieldCheck,
  Inbox,
  UserCheck,
  FileStack,
  Users,
  Bell,
  Settings,
  LogOut,
  ArrowLeft,
  ArrowRight,
  Trash2,
  Check,
  RefreshCw,
  Ban,
  UserPlus,
  FolderPlus,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  Eye,
  EyeOff
} from 'lucide-react';

const S = ['Pending', 'Processing', 'Approved', 'Released'] as const;

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'default';

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [users, setUsers] = useState<User[]>([]);
  const [types, setTypes] = useState<DocumentType[]>([]);
  const [requests, setRequests] = useState<DocumentRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const pendU = users.filter(u => u.role === 'Resident' && !u.verified);
  const unreadCount = notifications.filter(n => currentUser && n.uid === currentUser.id && !n.read).length;

  const [view, setView] = useState<string>('requests');
  const [selReqId, setSelReqId] = useState<number | null>(null);
  const [selVerifyUserId, setSelVerifyUserId] = useState<number | null>(null);
  const [filterQueue, setFilterQueue] = useState<number>(-1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [selectedDocTypeId, setSelectedDocTypeId] = useState<number>(1);

  // Reusable Toast / Alert notification state
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = (message: string, type: ToastType = 'default', title?: string, duration?: number) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev.slice(-2), { id, type, title, message, duration }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const showSuccess = (message: string, title = 'Success') => showToast(message, 'success', title);
  const showError = (message: string, title = 'Error') => showToast(message, 'error', title);
  const showWarning = (message: string, title = 'Warning') => showToast(message, 'warning', title);
  const showInfo = (message: string, title = 'Notice') => showToast(message, 'info', title);

  // Settings state
  const [sz, setSz] = useState<number>(() => {
    try {
      const q = localStorage.getItem('bcrts');
      const s = q ? (+q[0] || 0) : 0;
      const t = q ? (+q[1] || 0) : 0;
      const d = document.documentElement;
      d.style.zoom = ['1', '1.2', '1.4'][s];
      if (t) {
        d.dataset.theme = ['', 'light', 'dark'][t];
      }
      return s;
    } catch (e) {
      return 0;
    }
  });
  const [tm, setTm] = useState<number>(() => {
    try {
      const q = localStorage.getItem('bcrts');
      return q ? (+q[1] || 0) : 0;
    } catch (e) {
      return 0;
    }
  });

  const [showNewDocForm, setShowNewDocForm] = useState(false);
  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [showWalkInForm, setShowWalkInForm] = useState(false);
  const [verifySearchQuery, setVerifySearchQuery] = useState('');
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDestructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // Load initial session & data
  useEffect(() => {
    async function initSession() {
      const token = getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const u = await getProfileApi();
        setCurrentUser(u);
        setView(u.role === 'Resident' ? (u.verified ? 'requests' : 'vfy') : 'queue');
        await loadAppData(u);
      } catch (err) {
        removeToken();
      } finally {
        setLoading(false);
      }
    }
    initSession();
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const loadAppData = async (userObj = currentUser) => {
    try {
      const [tList, rList, nList] = await Promise.all([
        getDocumentTypesApi(),
        getDocumentRequestsApi(),
        getNotificationsApi(),
      ]);
      setTypes(tList);
      setRequests(rList);
      setNotifications(nList);
      if (userObj && userObj.role !== 'Resident') {
        const uList = await getUsersApi();
        setUsers(uList);
      }
    } catch (err: any) {
      console.error('Failed to load app data:', err);
    }
  };

  const applySettings = (newSz: number, newTm: number) => {
    const d = document.documentElement;
    d.style.zoom = ['1', '1.2', '1.4'][newSz];
    if (newTm) {
      d.dataset.theme = ['', 'light', 'dark'][newTm];
    } else {
      delete d.dataset.theme;
    }
    try {
      localStorage.setItem('bcrts', newSz + '' + newTm);
    } catch (e) {}
  };

  // Animate numbers on view change & scroll to top
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const appEl = document.getElementById('app');
    if (appEl) appEl.className = 'a';
    setTimeout(() => {
      document.querySelectorAll('[data-n]').forEach((e: any) => {
        const n = +e.dataset.n;
        const t0 = performance.now();
        (function step(t) {
          const p = Math.min(1, (t - t0) / 800);
          e.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        })(t0);
      });
      const f = document.querySelector('.fl') as HTMLElement;
      if (f && f.dataset.w) {
        f.style.width = f.dataset.w + '%';
      }
    }, 50);
  }, [currentUser, view, selReqId, selVerifyUserId, filterQueue, requests]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100dvh', fontFamily: 'sans-serif' }}>
        Loading BCRTS...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <AuthScreen
          isRegistering={isRegistering}
          setIsRegistering={setIsRegistering}
          showError={showError}
          showWarning={showWarning}
          showSuccess={showSuccess}
          onLogin={async (email: string, pass: string) => {
            try {
              await loginApi({ email, password: pass });
              const u = await getProfileApi();
              setCurrentUser(u);
              setView(u.role === 'Resident' ? (u.verified ? 'requests' : 'vfy') : 'queue');
              await loadAppData(u);
            } catch (err: any) {
              throw err;
            }
          }}
          onRegister={async (data: any) => {
            try {
              await registerApi(data);
              await loginApi({ email: data.email, password: data.password });
              const u = await getProfileApi();
              setCurrentUser(u);
              setView('vfy');
              await loadAppData(u);
              showSuccess('Account created. Please get verified at the barangay hall.', 'Registration Success');
            } catch (err: any) {
              showError(err.message || 'Registration failed.', 'Registration Error');
            }
          }}
        />
        <ToastContainer toasts={toasts} removeToast={removeToast} />
      </>
    );
  }

  return (
    <div id="app" className={`a ${mobileMenuOpen ? 'menu-open' : ''}`} style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <header className="hd">
        <div className="lg">BCRTS<b>.</b></div>
        {currentUser.role === 'Resident' ? (
          currentUser.verified ? (
            <>
              <button className={`nv m ${view === 'requests' ? 'on' : ''}`} onClick={() => setView('requests')}><FileText size={18} /> Requests</button>
              <button className={`nv m ${view === 'new' ? 'on' : ''}`} onClick={() => setView('new')}><Plus size={18} /> New request</button>
            </>
          ) : (
            <button className={`nv m ${view === 'vfy' ? 'on' : ''}`} onClick={() => setView('vfy')}><ShieldCheck size={18} /> Verify account</button>
          )
        ) : (
          <>
            <button className={`nv m ${view === 'queue' ? 'on' : ''}`} onClick={() => setView('queue')}><Inbox size={18} /> Queue</button>
            <button className={`nv m ${view === 'verify' ? 'on' : ''}`} onClick={() => setView('verify')}><UserCheck size={18} /> Verification <BubbleCounter count={pendU.length} variant="danger" /></button>
            <button className={`nv m ${view === 'types' ? 'on' : ''}`} onClick={() => setView('types')}><FileStack size={18} /> Documents</button>
            {currentUser.role === 'Admin' && (
              <button className={`nv m ${view === 'users' ? 'on' : ''}`} onClick={() => setView('users')}><Users size={18} /> Users</button>
            )}
          </>
        )}
        <div className="sp"></div>
        <button className="nv m mobile-bell-btn" onClick={() => setDrawerOpen(!drawerOpen)}>
          <Bell size={18} /> <span className="bell-text">Notifications</span> <BubbleCounter count={unreadCount} variant="accent" />
        </button>
        <button className={`nv m ${view === 'settings' ? 'on' : ''}`} onClick={() => setView('settings')}><Settings size={18} /> Settings</button>
        <button className="nv m" onClick={() => { removeToken(); setCurrentUser(null); setView('requests'); }}><LogOut size={18} /> Sign out</button>
        <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          <Menu size={22} />
        </button>
      </header>

      {mobileMenuOpen && (
        <div className="mobile-nav-backdrop" onClick={() => setMobileMenuOpen(false)} />
      )}
      <div className={`mobile-nav-panel ${mobileMenuOpen ? 'o' : ''}`}>
        <div className="mobile-nav-header">
          <span style={{ fontWeight: 700, fontSize: '18px', color: '#fff' }}>Menu</span>
          <button className="nv m" onClick={() => setMobileMenuOpen(false)} style={{ minHeight: '40px', minWidth: '40px', padding: '8px', border: '1px solid #2b4468', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={20} />
          </button>
        </div>
        <div className="mobile-nav-body">
          {currentUser.role === 'Resident' ? (
            currentUser.verified ? (
              <>
                <button className={view === 'requests' ? 'on' : ''} onClick={() => { setView('requests'); setMobileMenuOpen(false); }}><FileText size={18} /> Requests</button>
                <button className={view === 'new' ? 'on' : ''} onClick={() => { setView('new'); setMobileMenuOpen(false); }}><Plus size={18} /> New request</button>
              </>
            ) : (
              <button className={view === 'vfy' ? 'on' : ''} onClick={() => { setView('vfy'); setMobileMenuOpen(false); }}><ShieldCheck size={18} /> Verify account</button>
            )
          ) : (
            <>
              <button className={view === 'queue' ? 'on' : ''} onClick={() => { setView('queue'); setMobileMenuOpen(false); }}><Inbox size={18} /> Queue</button>
              <button className={view === 'verify' ? 'on' : ''} onClick={() => { setView('verify'); setMobileMenuOpen(false); }}><UserCheck size={18} /> Verification <BubbleCounter count={pendU.length} variant="danger" /></button>
              <button className={view === 'types' ? 'on' : ''} onClick={() => { setView('types'); setMobileMenuOpen(false); }}><FileStack size={18} /> Documents</button>
              {currentUser.role === 'Admin' && (
                <button className={view === 'users' ? 'on' : ''} onClick={() => { setView('users'); setMobileMenuOpen(false); }}><Users size={18} /> Users</button>
              )}
            </>
          )}
          <button className={view === 'settings' ? 'on' : ''} onClick={() => { setView('settings'); setMobileMenuOpen(false); }}><Settings size={18} /> Settings</button>
          <button onClick={() => { removeToken(); setCurrentUser(null); setView('requests'); setMobileMenuOpen(false); }}><LogOut size={18} /> Sign out</button>
        </div>
      </div>

      <main style={{ flex: 1 }}>
        {view === 'requests' && currentUser.role === 'Resident' && (
          <ResidentDashboard
            user={currentUser}
            requests={requests}
            types={types}
            onRequestClick={(id: number) => { setSelReqId(id); setView('detail'); }}
          />
        )}

        {view === 'queue' && currentUser.role !== 'Resident' && (
          <StaffQueue
            requests={requests}
            types={types}
            users={users}
            filterQueue={filterQueue}
            setFilterQueue={setFilterQueue}
            onRequestClick={(id: number) => { setSelReqId(id); setView('detail'); }}
            onAdvance={async (id: number) => {
              const r = requests.find(x => x.id === id);
              if (!r) return;
              const idx = S.indexOf(r.status as any);
              if (idx < 0 || idx >= 3) return;
              const nextStatus = S[idx + 1];
              try {
                await updateDocumentRequestStatusApi(id, { status: nextStatus, remarks: `Status updated to ${nextStatus}` });
                await loadAppData();
                showSuccess(`Advanced to ${nextStatus}.`, 'Request Updated');
              } catch (err: any) {
                showError(err.message || 'Failed to advance request', 'Action Failed');
              }
            }}
          />
        )}

        {view === 'new' && currentUser.role === 'Resident' && (
          <NewRequest
            user={currentUser}
            types={types}
            requests={requests}
            selectedDocTypeId={selectedDocTypeId}
            setSelectedDocTypeId={setSelectedDocTypeId}
            showError={showError}
            showWarning={showWarning}
            onCreateRequest={async (newReqData: any) => {
              try {
                const created = await createDocumentRequestApi(newReqData);
                await loadAppData();
                setSelReqId(created.id);
                setView('detail');
                showSuccess('Request submitted successfully.', 'Success');
              } catch (err: any) {
                showError(err.message || 'Failed to create request', 'Request Error');
              }
            }}
          />
        )}

        {view === 'detail' && selReqId !== null && (
          <RequestDetail
            reqId={selReqId}
            requests={requests}
            types={types}
            users={users}
            currentUser={currentUser}
            notifications={notifications}
            onBack={() => setView(currentUser.role === 'Resident' ? 'requests' : 'queue')}
            onUpdateRequests={setRequests}
            showToast={showToast}
            showError={showError}
            showSuccess={showSuccess}
            showWarning={showWarning}
            setConfirmModal={setConfirmModal}
            onReloadData={loadAppData}
            setView={setView}
          />
        )}

        {view === 'vfy' && currentUser.role === 'Resident' && (
          <VerifyAccount
            user={currentUser}
            onCheckVerified={async () => {
              const u = await getProfileApi();
              setCurrentUser(u);
              if (u.verified) {
                setView('requests');
                showSuccess('Account is verified!', 'Verified');
              } else {
                showInfo('Account not yet verified by staff.', 'Pending Verification');
              }
            }}
          />
        )}

        {view === 'verify' && currentUser.role !== 'Resident' && (
          <StaffVerification
            users={users}
            currentUser={currentUser}
            verifySearchQuery={verifySearchQuery}
            setVerifySearchQuery={setVerifySearchQuery}
            showWalkInForm={showWalkInForm}
            setShowWalkInForm={setShowWalkInForm}
            onOpenUserDetail={(uid: number) => { setSelVerifyUserId(uid); setView('vdet'); }}
            onReloadData={loadAppData}
            showToast={showToast}
            showError={showError}
            showSuccess={showSuccess}
            showWarning={showWarning}
          />
        )}

        {view === 'vdet' && selVerifyUserId !== null && currentUser.role !== 'Resident' && (
          <VerifyResidentDetail
            userId={selVerifyUserId}
            users={users}
            currentUser={currentUser}
            onBack={() => setView('verify')}
            showError={showError}
            showSuccess={showSuccess}
            onVerifyUser={async (uid: number) => {
              try {
                await updateUserApi(uid, {
                  verified: true,
                  verifiedBy: currentUser.id,
                  verifiedAt: new Date().toISOString(),
                });
                await loadAppData();
                showSuccess('Resident verified successfully.', 'Verified');
                setView('verify');
              } catch (err: any) {
                showError(err.message || 'Failed to verify resident', 'Verification Failed');
              }
            }}
          />
        )}

        {view === 'types' && currentUser.role !== 'Resident' && (
          <DocumentTypesManager
            types={types}
            currentUser={currentUser}
            showNewDocForm={showNewDocForm}
            setShowNewDocForm={setShowNewDocForm}
            onReloadData={loadAppData}
            setConfirmModal={setConfirmModal}
            showToast={showToast}
            showError={showError}
            showSuccess={showSuccess}
            showWarning={showWarning}
          />
        )}

        {view === 'users' && currentUser.role === 'Admin' && (
          <UsersManager
            users={users}
            currentUser={currentUser}
            showNewUserForm={showNewUserForm}
            setShowNewUserForm={setShowNewUserForm}
            onReloadData={loadAppData}
            setConfirmModal={setConfirmModal}
            showToast={showToast}
            showError={showError}
            showSuccess={showSuccess}
            showWarning={showWarning}
          />
        )}

        {view === 'settings' && (
          <SettingsScreen
            user={currentUser}
            sz={sz}
            setSz={(s: number) => { setSz(s); applySettings(s, tm); }}
            tm={tm}
            setTm={(t: number) => { setTm(t); applySettings(sz, t); }}
            showError={showError}
            showSuccess={showSuccess}
            showWarning={showWarning}
            onUpdateUser={async (updated: User) => {
              try {
                const res = await updateUserApi(updated.id, {
                  fullName: updated.fullName,
                  contactNumber: updated.contactNumber,
                  email: updated.email,
                });
                setCurrentUser(res);
                await loadAppData(res);
                showSuccess('Settings updated successfully.', 'Saved');
              } catch (err: any) {
                showError(err.message || 'Failed to update settings', 'Update Failed');
              }
            }}
          />
        )}
      </main>

      <NotificationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        notifications={notifications}
        currentUser={currentUser}
        showError={showError}
        showSuccess={showSuccess}
        onMarkAllRead={async () => {
          try {
            const unread = notifications.filter(n => n.uid === currentUser.id && !n.read);
            await Promise.all(unread.map(n => updateNotificationApi(n.id, { isRead: true })));
            await loadAppData();
            showSuccess('All notifications marked as read.', 'Notifications');
          } catch (err: any) {
            showError(err.message || 'Failed to update notifications', 'Update Failed');
          }
        }}
        onNotificationClick={async (n: NotificationItem) => {
          try {
            await updateNotificationApi(n.id, { isRead: true });
            await loadAppData();
            if (n.rq) {
              setSelReqId(n.rq);
              setView('detail');
              setDrawerOpen(false);
            }
          } catch (err: any) {}
        }}
      />

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        isOpen={!!confirmModal?.isOpen}
        title={confirmModal?.title || 'Confirm action'}
        message={confirmModal?.message || 'Are you sure you want to proceed?'}
        confirmText={confirmModal?.confirmText}
        cancelText={confirmModal?.cancelText}
        isDestructive={confirmModal?.isDestructive ?? true}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onClose={() => setConfirmModal(null)}
      />
    </div>
  );
}

// ----------------------------------------------------
// Reusable Confirmation Modal Subcomponent
// ----------------------------------------------------

function ConfirmModal({ isOpen, title, message, confirmText = 'Confirm delete', cancelText = 'Cancel', isDestructive = true, onConfirm, onClose }: any) {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          {isDestructive ? <AlertTriangle size={28} style={{ color: 'var(--er)', flexShrink: 0 }} /> : <Info size={28} style={{ color: 'var(--acc)', flexShrink: 0 }} />}
          <h2 style={{ font: '700 clamp(22px, 3vw, 28px)/1.2 var(--f)', color: 'var(--ink)' }}>{title}</h2>
        </div>
        <div style={{ fontSize: '18px', lineHeight: '1.45', color: 'var(--mut)', marginBottom: '28px', overflowWrap: 'anywhere' }}>
          {message}
        </div>
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button className="ab x" onClick={onClose} style={{ minWidth: '110px', justifyContent: 'center' }}>
            {cancelText}
          </button>
          <button className={`ab ${isDestructive ? 'destructive' : ''}`} onClick={() => { onConfirm(); onClose(); }}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// Reusable Bubble Counter Component
// ----------------------------------------------------

function BubbleCounter({ count, variant = 'primary', max, showZero = false, style, className }: {
  count: number | string;
  variant?: 'primary' | 'success' | 'danger' | 'muted' | 'accent';
  max?: number;
  showZero?: boolean;
  style?: React.CSSProperties;
  className?: string;
}) {
  const numericCount = typeof count === 'number' ? count : parseInt(count, 10);
  if (isNaN(numericCount)) {
    if (!count || (count === '0' && !showZero)) return null;
    return <span className={`bubble-counter ${variant} ${className || ''}`} style={style}>{count}</span>;
  }
  if (numericCount <= 0 && !showZero) return null;
  const displayVal = max && numericCount > max ? `${max}+` : numericCount;

  return (
    <span className={`bubble-counter ${variant} ${className || ''}`} style={style}>
      {displayVal}
    </span>
  );
}

// ----------------------------------------------------
// Toast Container & Card Subcomponents
// ----------------------------------------------------

function ToastContainer({ toasts, removeToast }: { toasts: ToastItem[]; removeToast: (id: string) => void }) {
  if (toasts.length === 0) return null;
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <ToastItemCard key={t.id} toast={t} onClose={() => removeToast(t.id)} />
      ))}
    </div>
  );
}

function ToastItemCard({ toast, onClose }: { toast: ToastItem; onClose: () => void }) {
  const [isExiting, setIsExiting] = useState(false);

  const handleClose = () => {
    if (isExiting) return;
    setIsExiting(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  useEffect(() => {
    const duration = toast.duration || 4500;
    const timer = setTimeout(() => {
      handleClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [toast]);

  const getIcon = () => {
    switch (toast.type) {
      case 'success': return <CheckCircle2 size={22} style={{ color: 'var(--ok)', flexShrink: 0, marginTop: '2px' }} />;
      case 'error': return <AlertCircle size={22} style={{ color: 'var(--er)', flexShrink: 0, marginTop: '2px' }} />;
      case 'warning': return <AlertTriangle size={22} style={{ color: 'var(--mut)', flexShrink: 0, marginTop: '2px' }} />;
      case 'info': return <Info size={22} style={{ color: 'var(--acc)', flexShrink: 0, marginTop: '2px' }} />;
      default: return <Check size={22} style={{ color: 'var(--acc)', flexShrink: 0, marginTop: '2px' }} />;
    }
  };

  const typeClass = toast.type !== 'default' ? toast.type : '';

  return (
    <div className={`toast-card ${typeClass} ${isExiting ? 'exiting' : ''}`}>
      {getIcon()}
      <div style={{ flex: 1, minWidth: 0 }}>
        {toast.title && <div className="m" style={{ fontSize: '17px', marginBottom: '4px', fontWeight: 700, color: 'var(--ink)' }}>{toast.title}</div>}
        <div style={{ fontSize: '17px', lineHeight: 1.4, overflowWrap: 'anywhere', color: 'var(--ink)' }}>{toast.message}</div>
      </div>
      <button onClick={handleClose} style={{ background: 'none', border: 0, cursor: 'pointer', color: 'var(--mut)', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} aria-label="Close notification">
        <X size={18} />
      </button>
    </div>
  );
}

// ----------------------------------------------------
// Subcomponents
// ----------------------------------------------------

function AuthScreen({ isRegistering, setIsRegistering, onLogin, onRegister, showError, showWarning }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [address, setAddress] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [emptyFields, setEmptyFields] = useState<Record<string, boolean>>({});

  const handleGo = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const missing: Record<string, boolean> = {};
    if (!email.trim()) missing.email = true;
    if (!password) missing.password = true;
    if (isRegistering) {
      if (!fullName.trim()) missing.fullName = true;
      if (!birthDate) missing.birthDate = true;
      if (!address.trim()) missing.address = true;
      if (!confirmPassword) missing.confirmPassword = true;
      if (!agreed) missing.agreed = true;
    }

    if (Object.keys(missing).length > 0) {
      setEmptyFields(missing);
      showWarning('Please fill up all required fields.', 'Validation Warning');
      return;
    }
    setEmptyFields({});

    if (isRegistering) {
      if (new Date(birthDate) >= new Date()) {
        showError('Enter a valid birth date.', 'Validation Error');
        return;
      }
      if (password.length < 12 || password.length > 72) {
        showError('Password must be 12 to 72 characters.', 'Validation Error');
        return;
      }
      if (password !== confirmPassword) {
        showError('Passwords do not match.', 'Validation Error');
        return;
      }
      if (!agreed) {
        showWarning('Please agree to the Privacy Notice.', 'Privacy Notice');
        return;
      }
      onRegister({
        fullName,
        email,
        password,
        contactNumber,
        birthDate,
        address,
      });
    } else {
      try {
        await onLogin(email, password);
      } catch (err: any) {
        setLoginError(err.message || 'Incorrect email or password.');
        setPassword('');
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500);
      }
    }
  };

  return (
    <div className="au">
      <div className="al">
        <div className="tp"><span className="lg">BCRTS<b>.</b></span></div>
        <h1 className="hu">
          <span className="ln"><span style={{ '--i': 0 } as any}>Request.</span></span>
          <span className="ln"><span style={{ '--i': 1 } as any}>Track.</span></span>
          <span className="ln"><span style={{ '--i': 2 } as any}><em>Receive.</em></span></span>
        </h1>
        <p className="m">Barangay Certificate Request and Tracking System</p>
      </div>
      <div className={`ar ${isShaking ? 'shake' : ''}`}>
        <h1 className="ti rv" style={{ padding: '0 0 8px 0', fontSize: 'clamp(36px, 5vw, 64px)' }}>
          {isRegistering ? 'Register account.' : 'Welcome back.'}
        </h1>
        <div className="lb m" style={{ padding: '0 0 20px' }}>
          {isRegistering ? 'Provide your details to submit certificate requests' : 'Sign in to track and request barangay certificates'}
        </div>
        {!isRegistering && loginError && (
          <div className="rv" style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '14px 18px',
            background: 'rgba(179, 38, 30, 0.08)',
            color: 'var(--er)',
            marginBottom: '20px',
            fontSize: '17px',
            fontWeight: 700,
            borderLeft: '4px solid var(--er)'
          }}>
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <span>{loginError}</span>
          </div>
        )}
        {isRegistering && (
          <>
            <div className="lb m" style={{ padding: '0 0 8px' }}>Full name <span style={{ color: 'var(--er)' }}>*</span></div>
            <div className="fg" style={{ padding: '0 0 20px' }}>
              <input
                className="in"
                value={fullName}
                onChange={e => { setFullName(e.target.value); if (emptyFields.fullName) setEmptyFields(prev => ({ ...prev, fullName: false })); }}
                maxLength={100}
                placeholder="Enter your full name"
                style={emptyFields.fullName ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div className="lb m" style={{ padding: '0 0 8px' }}>Birth date <span style={{ color: 'var(--er)' }}>*</span></div>
            <div className="fg" style={{ padding: '0 0 20px' }}>
              <input
                className="in"
                type="date"
                value={birthDate}
                onChange={e => { setBirthDate(e.target.value); if (emptyFields.birthDate) setEmptyFields(prev => ({ ...prev, birthDate: false })); }}
                style={emptyFields.birthDate ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div className="lb m" style={{ padding: '0 0 8px' }}>Address <span style={{ color: 'var(--er)' }}>*</span></div>
            <div className="fg" style={{ padding: '0 0 20px' }}>
              <input
                className="in"
                value={address}
                onChange={e => { setAddress(e.target.value); if (emptyFields.address) setEmptyFields(prev => ({ ...prev, address: false })); }}
                maxLength={150}
                placeholder="Purok, street, barangay"
                style={emptyFields.address ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div className="lb m" style={{ padding: '0 0 8px' }}>Contact number (optional)</div>
            <div className="fg" style={{ padding: '0 0 20px' }}><input className="in" value={contactNumber} onChange={e => setContactNumber(e.target.value)} maxLength={20} placeholder="09XXXXXXXXX" /></div>
          </>
        )}
        <form onSubmit={handleGo} noValidate>
          <div className="lb m" style={{ padding: '0 0 8px' }}>Email address <span style={{ color: 'var(--er)' }}>*</span></div>
          <div className="fg" style={{ padding: '0 0 20px' }}>
            <input
              className="in"
              type="email"
              value={email}
              onChange={e => { setEmail(e.target.value); setLoginError(null); if (emptyFields.email) setEmptyFields(prev => ({ ...prev, email: false })); }}
              maxLength={150}
              placeholder="name@example.com"
              style={loginError || emptyFields.email ? { borderColor: 'var(--er)' } : undefined}
            />
          </div>
          <div className="lb m" style={{ padding: '0 0 8px' }}>Password <span style={{ color: 'var(--er)' }}>*</span></div>
          <div className="fg" style={{ padding: '0 0 20px' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                className="in"
                type={isRegistering ? 'password' : (showLoginPassword ? 'text' : 'password')}
                value={password}
                onChange={e => { setPassword(e.target.value); setLoginError(null); if (emptyFields.password) setEmptyFields(prev => ({ ...prev, password: false })); }}
                maxLength={72}
                placeholder={isRegistering ? 'Create a secure password (12–72 chars)' : 'Enter your password'}
                style={loginError || emptyFields.password ? { borderColor: 'var(--er)', paddingRight: isRegistering ? '16px' : '54px' } : (isRegistering ? undefined : { paddingRight: '54px' })}
              />
              {!isRegistering && (
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    background: 'none',
                    border: 0,
                    cursor: 'pointer',
                    color: 'var(--mut)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '8px'
                  }}
                  aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                >
                  {showLoginPassword ? <EyeOff size={24} /> : <Eye size={24} />}
                </button>
              )}
            </div>
          </div>
          {isRegistering && (
            <>
              <div className="lb m" style={{ padding: '0 0 8px' }}>Confirm password <span style={{ color: 'var(--er)' }}>*</span></div>
              <div className="fg" style={{ padding: '0 0 20px' }}>
                <input
                  className="in"
                  type="password"
                  value={confirmPassword}
                  onChange={e => { setConfirmPassword(e.target.value); if (emptyFields.confirmPassword) setEmptyFields(prev => ({ ...prev, confirmPassword: false })); }}
                  maxLength={72}
                  placeholder="Re-enter your password"
                  style={emptyFields.confirmPassword ? { borderColor: 'var(--er)' } : undefined}
                />
              </div>
            </>
          )}
          {isRegistering && (
            <label className="cb s"><input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} /><span>I agree that the barangay may keep these details to process my document requests, as explained in the Privacy Notice. My account stays unverified until I show a valid ID at the barangay hall.</span></label>
          )}
          <button className="bg" type="submit"><span>{isRegistering ? 'Create account' : 'Sign in'}</span><b>→</b></button>
        </form>
        <button className="m sw" onClick={() => setIsRegistering(!isRegistering)}>
          {isRegistering ? 'Have an account? Sign in' : 'New resident? Register'}
        </button>
      </div>
    </div>
  );
}

function ResidentDashboard({ user, requests, types, onRequestClick }: any) {
  const myReqs = requests.filter((r: DocumentRequest) => r.rid === user.id);
  const inProgress = myReqs.filter((r: DocumentRequest) => r.status !== 'Released' && r.status !== 'Expired').length;
  const ready = myReqs.filter((r: DocumentRequest) => r.status === 'Approved').length;

  const renderBan = () => {
    if (user.strikes >= 3) {
      return <div className="bn rv" style={{ '--i': 2 } as any}>Your account is restricted after 3 unclaimed documents, so you cannot submit new requests. Please visit the barangay hall to have it lifted.</div>;
    }
    if (user.strikes > 0) {
      return <div className="bn w rv" style={{ '--i': 2 } as any}>You have {user.strikes} of 3 strikes for unclaimed documents. Please claim approved documents on time.</div>;
    }
    return null;
  };

  return (
    <div style={{ paddingBottom: '40px' }}>
      <h1 className="ti rv">Good day,<br /><em>{user.fullName.split(' ')[0]}.</em></h1>
      {renderBan()}
      <div className="sts">
        <div className="rv" style={{ '--i': 2 } as any}><b data-n={inProgress}>{inProgress}</b><span className="m">In progress</span></div>
        <div className="rv" style={{ '--i': 3 } as any}><b data-n={ready}>{ready}</b><span className="m">Ready to collect</span></div>
        <div className="rv" style={{ '--i': 4 } as any}><b data-n={myReqs.length}>{myReqs.length}</b><span className="m">All requests</span></div>
      </div>
      <div className="lb m rv" style={{ '--i': 3 } as any}>Your requests</div>
      {myReqs.length === 0 ? (
        <div className="em m">Nothing here yet.</div>
      ) : (
        myReqs.map((r: DocumentRequest, i: number) => {
          const tName = types.find((t: DocumentType) => t.id === r.tid)?.documentName || 'Document';
          const stIdx = S.indexOf(r.status as any);
          const stClass = stIdx >= 0 ? 's' + stIdx : 's4';
          return (
            <div key={r.id} className="rw rv" style={{ '--i': i + 4 } as any} onClick={() => onRequestClick(r.id)}>
              <span className="m">#{String(r.id).padStart(4, '0')}</span>
              <span className="nm">{tName}</span>
              <span className={`st ${stClass}`}><i></i>{r.status}</span>
              <span className="m">{r.h[0]?.[1]?.slice(0, 10) || r.requestDate.slice(0, 10)}</span>
              <span>→</span>
            </div>
          );
        })
      )}
    </div>
  );
}

function StaffQueue({ requests, types, users, filterQueue, setFilterQueue, onRequestClick, onAdvance }: any) {
  const c = (sIdx: number) => requests.filter((r: DocumentRequest) => r.status === S[sIdx]).length;
  const list = filterQueue < 0 ? requests : filterQueue === 4 ? requests.filter((r: DocumentRequest) => !S.includes(r.status as any)) : requests.filter((r: DocumentRequest) => r.status === S[filterQueue]);

  return (
    <div style={{ paddingBottom: '40px' }}>
      <h1 className="ti rv">Queue,<br /><em>{c(0)} waiting.</em></h1>
      <div className="sts">
        <div className="rv" style={{ '--i': 2 } as any}><b data-n={c(0)}>{c(0)}</b><span className="m">Pending</span></div>
        <div className="rv" style={{ '--i': 3 } as any}><b data-n={c(1)}>{c(1)}</b><span className="m">Processing</span></div>
        <div className="rv" style={{ '--i': 4 } as any}><b data-n={c(2)}>{c(2)}</b><span className="m">Approved</span></div>
      </div>
      <div className="tb rv" style={{ '--i': 3 } as any}>
        {[-1, 0, 1, 2, 3, 4].map(s => (
          <button key={s} className={`m ${s === filterQueue ? 'on' : ''}`} onClick={() => setFilterQueue(s)}>
            {s < 0 ? 'All' : s === 4 ? 'Closed' : S[s]}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="em m">Nothing here yet.</div>
      ) : (
        list.map((r: DocumentRequest, i: number) => {
          const tName = types.find((t: DocumentType) => t.id === r.tid)?.documentName || 'Document';
          const residentName = users.find((u: User) => u.id === r.rid)?.fullName || 'Unknown';
          const stIdx = S.indexOf(r.status as any);
          const stClass = stIdx >= 0 ? 's' + stIdx : 's4';
          const canAdv = S.includes(r.status as any) && r.status !== 'Released';
          return (
            <div key={r.id} className="rw rv" style={{ '--i': i + 4 } as any} onClick={() => onRequestClick(r.id)}>
              <span className="m">#{String(r.id).padStart(4, '0')}</span>
              <span className="nm">{tName}<small>{residentName}</small></span>
              <span className={`st ${stClass}`}><i></i>{r.status}</span>
              <span className="m">{r.requestDate.slice(0, 10)}</span>
              {canAdv ? (
                <button className="ab" onClick={(e) => { e.stopPropagation(); onAdvance(r.id); }}>{S[stIdx + 1]} →</button>
              ) : (
                <span>→</span>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

function NewRequest({ types, selectedDocTypeId, setSelectedDocTypeId, onCreateRequest, showWarning }: any) {
  const [purpose, setPurpose] = useState('');
  const [isPurposeEmpty, setIsPurposeEmpty] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purpose.trim()) {
      setIsPurposeEmpty(true);
      showWarning('Please fill up all required fields.', 'Validation Warning');
      return;
    }
    setIsPurposeEmpty(false);
    onCreateRequest({
      documentTypeId: selectedDocTypeId,
      purpose,
    });
  };

  return (
    <form style={{ paddingBottom: '40px' }} onSubmit={handleSubmit} noValidate>
      <h1 className="ti rv">New<br /><em>request.</em></h1>
      <div className="lb m rv" style={{ '--i': 2 } as any}>01 — Choose a document</div>
      {types.map((t: DocumentType, i: number) => {
        const isSelected = selectedDocTypeId === t.id;
        const cls = t.isAvailable ? (isSelected ? 'dc on' : 'dc') : 'dc off';
        return (
          <div key={t.id} className={`rw ${cls} rv`} style={{ '--i': i + 3 } as any} onClick={() => t.isAvailable && setSelectedDocTypeId(t.id)}>
            <span className="m">0{i + 1}</span>
            <span className="nm">{t.documentName}<small>{t.description}</small></span>
            <span className="m">{t.isAvailable && t.processingTime ? `Ready in ${t.processingTime}` : ''}</span>
            {t.isAvailable && <span className="ck"></span>}
          </div>
        );
      })}
      <div className="lb m">02 — Purpose of the request <span style={{ color: 'var(--er)' }}>*</span></div>
      <div className="fg">
        <textarea
          className="in"
          value={purpose}
          onChange={e => { setPurpose(e.target.value); if (e.target.value.trim()) setIsPurposeEmpty(false); }}
          maxLength={255}
          placeholder="Example: Local employment application at XYZ Corp"
          style={isPurposeEmpty ? { borderColor: 'var(--er)' } : undefined}
        />
      </div>
      <button className="bg" type="submit"><span>Submit request</span><b>→</b></button>
    </form>
  );
}

function RequestDetail({ reqId, requests, types, users, currentUser, notifications, onBack, showError, showSuccess, showWarning, setConfirmModal, onReloadData, setView }: any) {
  const r = requests.find((x: DocumentRequest) => x.id === reqId);
  const [remarks, setRemarks] = useState('');

  if (!r) return <div className="em">Request not found.</div>;

  const t = types.find((tp: DocumentType) => tp.id === r.tid) || { documentName: 'Document', processingTime: '—' };
  const u = users.find((us: User) => us.id === r.rid) || { fullName: 'Unknown', email: '', contactNumber: '' };
  const usObj = (uid: number) => users.find((us: User) => us.id === uid) || { fullName: 'Unknown', email: '', contactNumber: '' };
  const sf = currentUser.role !== 'Resident';
  const latestH = r.h[r.h.length - 1] || ['Pending', r.requestDate, r.rid, 'Initial'];
  const rc = Math.max(...r.h.map((x: any) => S.indexOf(x[0])));
  const ap_ = r.h.find((x: any) => x[0] === 'Approved');
  const cl = !S.includes(r.status);

  const addD = (dtStr: string, days: number) => {
    try {
      const d = new Date(dtStr.replace(' ', 'T') + ':00Z');
      d.setUTCDate(d.getUTCDate() + days);
      return d.toISOString().slice(0, 10);
    } catch (e) {
      return '—';
    }
  };

  const detailsList = [
    ['Document', t.documentName],
    ['Processing time', t.processingTime || '—'],
    ['Resident', u.fullName],
    sf ? ['Contact', u.email + (u.contactNumber ? ' · ' + u.contactNumber : '')] : null,
    ['Purpose', r.purpose],
    ['Latest remark', latestH[3]],
    r.status === 'Approved' && ap_ ? ['Claim by', addD(ap_[1], 7)] : null,
    ['Status', `<span class="st s${S.includes(r.status as any) ? S.indexOf(r.status as any) : 4}"><i></i>${r.status}</span>`],
  ].filter(Boolean);

  const ns = notifications.filter((x: NotificationItem) => x.rq === r.id && x.uid === r.rid);

  const handleAdvance = async () => {
    const idx = S.indexOf(r.status as any);
    if (idx < 0 || idx >= 3) return;
    const nextStatus = S[idx + 1];
    try {
      await updateDocumentRequestStatusApi(r.id, {
        status: nextStatus,
        remarks: remarks || `Status updated to ${nextStatus}`,
      });
      await onReloadData();
      setRemarks('');
      showSuccess(`Advanced to ${nextStatus}.`, 'Request Updated');
    } catch (err: any) {
      showError(err.message || 'Failed to update request', 'Update Failed');
    }
  };

  const handleReject = async () => {
    if (!remarks.trim()) {
      showWarning('Remarks are required to reject a request.', 'Remarks Required');
      return;
    }
    try {
      await updateDocumentRequestStatusApi(r.id, {
        status: 'Expired' as any,
        remarks: `Rejected: ${remarks}`,
      });
      await onReloadData();
      showSuccess('Request rejected.', 'Request Rejected');
    } catch (err: any) {
      showError(err.message || 'Failed to reject request', 'Rejection Failed');
    }
  };

  const handleExpiredStrike = async () => {
    try {
      await updateDocumentRequestStatusApi(r.id, {
        status: 'Expired' as any,
        remarks: remarks || 'Not claimed within 7 days. Added strike.',
      });
      const userObj = users.find((us: User) => us.id === r.rid);
      if (userObj) {
        await updateUserApi(userObj.id, { strikes: (userObj.strikes || 0) + 1 });
      }
      await onReloadData();
      showWarning('Marked as not claimed (strike added).', 'Unclaimed Strike');
    } catch (err: any) {
      showError(err.message || 'Failed to update', 'Update Failed');
    }
  };

  return (
    <div style={{ paddingBottom: '40px' }}>
      <button className="bk m" onClick={onBack}><ArrowLeft size={18} /> Back</button>
      <div className="dg">
        <div>
          <div className="m" style={{ color: 'var(--mut)' }}>Request</div>
          <h1 className="ref rv">#{String(r.id).padStart(4, '0')}</h1>
        </div>
        <div className="dl">
          {detailsList.map((d: any, idx: number) => (
            <div key={idx}>
              <span className="m">{d[0]}</span>
              <span dangerouslySetInnerHTML={{ __html: d[1] }}></span>
            </div>
          ))}
        </div>
      </div>

      {cl && (
        <div className="bn" style={{ marginTop: '20px' }}>
          This request was {r.status.toLowerCase()}. {latestH[3]}
        </div>
      )}

      <div className="lb m">Progress</div>
      <div className="tk"><div className="fl" style={{ width: `${(Math.max(0, rc) + 1) * 25}%` }} data-w={(Math.max(0, rc) + 1) * 25}></div></div>
      <div className="tl">
        {S.map((s, i) => {
          const e = r.h.find((x: any) => x[0] === s);
          return (
            <div key={s} className={i <= rc ? '' : 'no'}>
              <div className="m">0{i + 1}</div>
              <div className="n">{s}</div>
              <div className="m x">{e ? e[1] : '—'}</div>
            </div>
          );
        })}
      </div>

      {sf && !['Released', 'Expired'].includes(r.status) && (
        <>
          <div className="lb m">Remarks for the resident (optional, required to reject)</div>
          <div className="fg">
            <input className="in" value={remarks} onChange={e => setRemarks(e.target.value)} maxLength={255} placeholder="Example: Please bring a valid ID when claiming" />
          </div>
          {r.status === 'Approved' && (
            <p className="em" style={{ paddingTop: 0 }}>Before releasing, check that the claimant’s ID matches the name on this request.</p>
          )}
          <button className="bg" onClick={handleAdvance}>
            <span>Advance to {S[S.indexOf(r.status as any) + 1]}</span><b>→</b>
          </button>
          <div className="fg" style={{ paddingTop: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {S.indexOf(r.status as any) < 2 ? (
              <button className="ab x" onClick={handleReject}><Ban size={16} /> Reject request</button>
            ) : (
              <button className="ab x" onClick={handleExpiredStrike}><AlertCircle size={16} /> Mark as not claimed (adds a strike)</button>
            )}
          </div>
        </>
      )}

      <div className="lb m">Status history</div>
      {r.h.slice().reverse().map((x: any, i: number) => (
        <div key={i} className="rw nh h3">
          <span className="m">{x[1]}</span>
          <span>{x[0]}</span>
          <span>
            {x[3]}
            <span className="sm">{usObj(x[2]).fullName}</span>
          </span>
        </div>
      ))}

      <div className="lb m">Notifications for this request</div>
      {ns.length === 0 ? (
        <div className="em m">None yet.</div>
      ) : (
        ns.map((x: NotificationItem) => (
          <div key={x.id} className="rw nh h3">
            <span className="m">{x.t}</span>
            <span className="m">{x.ch}</span>
            <span>{x.m}</span>
          </div>
        ))
      )}

      {currentUser.role === 'Admin' && (
        <div className="fg" style={{ paddingTop: '24px' }}>
          <button className="ab x" onClick={() => {
            setConfirmModal({
              isOpen: true,
              title: 'Delete request',
              message: `Are you sure you want to permanently delete request #${String(r.id).padStart(4, '0')}? This action cannot be undone.`,
              confirmText: 'Delete request',
              isDestructive: true,
              onConfirm: async () => {
                try {
                  await deleteDocumentRequestApi(r.id);
                  await onReloadData();
                  setView('queue');
                  showSuccess('Request deleted.', 'Deleted');
                } catch (err: any) {
                  showError(err.message || 'Failed to delete request', 'Deletion Failed');
                }
              }
            });
          }}>
            <Trash2 size={16} /> Delete request
          </button>
        </div>
      )}
    </div>
  );
}

function VerifyAccount({ user, onCheckVerified }: any) {
  return (
    <div style={{ paddingBottom: '40px' }}>
      <h1 className="ti rv">Verify your<br /><em>account.</em></h1>
      <div className="dg rv" style={{ '--i': 2 } as any}>
        <div>
          <div className="m" style={{ fontSize: '17px', color: 'var(--mut)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Verification status</div>
          <div style={{ font: '700 clamp(24px, 3.5vw, 38px)/1.2 var(--f)', color: 'var(--acc)', marginBottom: '16px', letterSpacing: '-0.02em' }}>Pending Hall Staff Verification</div>
          <div style={{ fontSize: '20px', lineHeight: '1.45', color: 'var(--ink)', marginBottom: '24px', fontWeight: 400 }}>
            Staff will verify your account using your registered full name and valid ID.
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button className="ab" onClick={onCheckVerified}><Check size={18} /> Check verification status</button>
          </div>
        </div>
      </div>
      <div className="lb m">What to do — step by step</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', padding: '0 20px 28px' }}>
        {[
          {
            step: '01',
            title: 'Visit the barangay hall',
            desc: 'Head over to your local barangay hall during operating hours.',
            svg: (
              <svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 56h56M8 56V24l24-16 24 16v32M20 56V40h24v16M16 24h32M32 8v4" />
              </svg>
            )
          },
          {
            step: '02',
            title: 'Present valid ID & name',
            desc: 'Present one valid ID and state your full registered name to the staff.',
            svg: (
              <svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="6" y="12" width="52" height="40" rx="4" />
                <circle cx="22" cy="28" r="7" />
                <path d="M12 44c0-4 4-8 10-8s10 4 10 8M36 26h16M36 34h12" />
              </svg>
            )
          },
          {
            step: '03',
            title: 'Staff search & verify',
            desc: 'Staff search your name in system records and verify your account on the spot.',
            svg: (
              <svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="28" cy="28" r="14" />
                <path d="M38 38l18 18M22 28h12M28 22v12" />
              </svg>
            )
          },
          {
            step: '04',
            title: 'Request from anywhere',
            desc: 'Your account is active! Request documents anytime, and visit only to claim them.',
            svg: (
              <svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="12" y="8" width="40" height="48" rx="4" />
                <path d="M20 20h24M20 30h16M22 42l6 6 14-14" />
              </svg>
            )
          }
        ].map((item, i) => (
          <div key={i} className="rv" style={{
            background: 'var(--sf)',
            border: '2px solid var(--ln)',
            padding: '28px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            animationDelay: `${(i + 3) * 70}ms`
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ font: '700 clamp(36px, 5vw, 52px)/1 var(--f)', letterSpacing: '-0.03em', color: 'var(--acc)' }}>{item.step}</div>
              <div style={{ color: 'var(--acc)' }}>{item.svg}</div>
            </div>
            <div>
              <div className="nm" style={{ fontSize: '22px', marginBottom: '8px' }}>{item.title}</div>
              <div style={{ fontSize: '17px', color: 'var(--mut)', lineHeight: 1.45 }}>{item.desc}</div>
            </div>
          </div>
        ))}
      </div>
      <p className="em">We do not collect or store a copy of your ID.</p>
    </div>
  );
}

function StaffVerification({ users, currentUser, verifySearchQuery, setVerifySearchQuery, showWalkInForm, setShowWalkInForm, onOpenUserDetail, onReloadData, showError, showSuccess }: any) {
  const residents = users.filter((u: User) => u.role === 'Resident');
  const pending = residents.filter((u: User) => !u.verified);
  const verifiedCount = residents.filter((u: User) => u.verified).length;
  const restrictedCount = residents.filter((u: User) => (u.strikes || 0) >= 3).length;

  // Walk-in form state
  const [wiName, setWiName] = useState('');
  const [wiBirth, setWiBirth] = useState('');
  const [wiAddress, setWiAddress] = useState('');
  const [wiContact, setWiContact] = useState('');
  const [wiEmail, setWiEmail] = useState('');
  const [wiPass, setWiPass] = useState('');
  const [wiConfirmPass, setWiConfirmPass] = useState('');
  const [wiEmpty, setWiEmpty] = useState<Record<string, boolean>>({});

  const filteredPending = pending.filter((u: User) =>
    !verifySearchQuery || (u.fullName + u.email).toLowerCase().includes(verifySearchQuery.toLowerCase())
  );

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing: Record<string, boolean> = {};
    if (!wiName.trim()) missing.wiName = true;
    if (!wiBirth) missing.wiBirth = true;
    if (!wiAddress.trim()) missing.wiAddress = true;
    if (!wiEmail.trim()) missing.wiEmail = true;
    if (!wiPass) missing.wiPass = true;
    if (!wiConfirmPass) missing.wiConfirmPass = true;

    if (Object.keys(missing).length > 0) {
      setWiEmpty(missing);
      showWarning('Please fill up all required fields.', 'Validation Warning');
      return;
    }
    setWiEmpty({});

    if (wiPass.length < 12 || wiPass.length > 72) {
      showError('Password must be 12 to 72 characters.', 'Validation Error');
      return;
    }
    if (wiPass !== wiConfirmPass) {
      showError('Passwords do not match.', 'Validation Error');
      return;
    }
    try {
      await createUserApi({
        fullName: wiName,
        email: wiEmail,
        password: wiPass,
        role: 'Resident',
        contactNumber: wiContact,
        birthDate: wiBirth,
        address: wiAddress,
        verified: true,
        strikes: 0,
      });
      await onReloadData();
      setShowWalkInForm(false);
      setWiName(''); setWiBirth(''); setWiAddress(''); setWiContact(''); setWiEmail(''); setWiPass(''); setWiConfirmPass('');
      showSuccess('Walk-in resident registered and verified.', 'Walk-in Verified');
    } catch (err: any) {
      showError(err.message || 'Failed to register walk-in resident', 'Registration Error');
    }
  };

  const liftRestriction = async (uid: number) => {
    try {
      await updateUserApi(uid, { strikes: 0 });
      await onReloadData();
      showSuccess('Restriction lifted / strikes cleared.', 'Restriction Lifted');
    } catch (err: any) {
      showError(err.message || 'Failed to lift restriction', 'Action Failed');
    }
  };

  return (
    <div style={{ paddingBottom: '40px' }}>
      <h1 className="ti rv">Verify<br /><em>residents.</em></h1>
      <div className="sts">
        <div className="rv" style={{ '--i': 2 } as any}><b data-n={pending.length}>{pending.length}</b><span className="m">Waiting</span></div>
        <div className="rv" style={{ '--i': 3 } as any}><b data-n={verifiedCount}>{verifiedCount}</b><span className="m">Verified</span></div>
        <div className="rv" style={{ '--i': 4 } as any}><b data-n={restrictedCount}>{restrictedCount}</b><span className="m">Restricted</span></div>
      </div>

      <div className="lb m">Search residents waiting for verification</div>
      <div className="fg">
        <input className="in" value={verifySearchQuery} onChange={e => setVerifySearchQuery(e.target.value)} placeholder="Search by name or email" />
      </div>

      {filteredPending.length === 0 ? (
        <div className="em m">No residents waiting for verification.</div>
      ) : (
        filteredPending.map((u: User, i: number) => (
          <div key={u.id} className="rw rv" style={{ '--i': i + 4 } as any} onClick={() => onOpenUserDetail(u.id)}>
            <span className="m">0{i + 1}</span>
            <span className="nm">{u.fullName}<small>{u.email}</small></span>
            <span className="m">Born {u.birthDate || '—'}</span>
            <span className="m">{(u.createdAt || '').slice(0, 10)}</span>
            <span>Review →</span>
          </div>
        ))
      )}

      <div className="lb m">Walk-in residents (elders or people without a phone)</div>
      <div className="fg">
        <button className="ab" onClick={() => setShowWalkInForm(!showWalkInForm)}>
          <UserPlus size={16} /> {showWalkInForm ? 'Close form' : 'Register and verify a walk-in resident'}
        </button>
      </div>

      {showWalkInForm && (
        <form onSubmit={handleWalkInSubmit} noValidate>
          <div className="gr">
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Full name <span style={{ color: 'var(--er)' }}>*</span></label>
              <input
                className="in"
                value={wiName}
                onChange={e => { setWiName(e.target.value); if (wiEmpty.wiName) setWiEmpty(prev => ({ ...prev, wiName: false })); }}
                maxLength={100}
                placeholder="Full name"
                style={wiEmpty.wiName ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Birth date <span style={{ color: 'var(--er)' }}>*</span></label>
              <input
                className="in"
                type="date"
                value={wiBirth}
                onChange={e => { setWiBirth(e.target.value); if (wiEmpty.wiBirth) setWiEmpty(prev => ({ ...prev, wiBirth: false })); }}
                style={wiEmpty.wiBirth ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div className="full" style={{ paddingBottom: '20px' }}>
              <label className="m lab">Address (purok, street) <span style={{ color: 'var(--er)' }}>*</span></label>
              <input
                className="in"
                value={wiAddress}
                onChange={e => { setWiAddress(e.target.value); if (wiEmpty.wiAddress) setWiEmpty(prev => ({ ...prev, wiAddress: false })); }}
                maxLength={150}
                placeholder="Address"
                style={wiEmpty.wiAddress ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div style={{ paddingBottom: '20px' }}><label className="m lab">Contact number (optional)</label><input className="in" value={wiContact} onChange={e => setWiContact(e.target.value)} maxLength={20} placeholder="Contact number" /></div>
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Email <span style={{ color: 'var(--er)' }}>*</span></label>
              <input
                className="in"
                type="email"
                value={wiEmail}
                onChange={e => { setWiEmail(e.target.value); if (wiEmpty.wiEmail) setWiEmpty(prev => ({ ...prev, wiEmail: false })); }}
                maxLength={150}
                placeholder="Email"
                style={wiEmpty.wiEmail ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Temporary password (12–72 characters) <span style={{ color: 'var(--er)' }}>*</span></label>
              <input
                className="in"
                type="password"
                value={wiPass}
                onChange={e => { setWiPass(e.target.value); if (wiEmpty.wiPass) setWiEmpty(prev => ({ ...prev, wiPass: false })); }}
                maxLength={72}
                placeholder="Password"
                style={wiEmpty.wiPass ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Confirm password <span style={{ color: 'var(--er)' }}>*</span></label>
              <input
                className="in"
                type="password"
                value={wiConfirmPass}
                onChange={e => { setWiConfirmPass(e.target.value); if (wiEmpty.wiConfirmPass) setWiEmpty(prev => ({ ...prev, wiConfirmPass: false })); }}
                maxLength={72}
                placeholder="Re-enter password"
                style={wiEmpty.wiConfirmPass ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
          </div>
          <button className="bg" type="submit"><span>Register and verify</span><b>→</b></button>
        </form>
      )}

      <div className="lb m">Strikes and restrictions</div>
      {residents.filter((u: User) => (u.strikes || 0) > 0).length === 0 ? (
        <div className="em m">No strikes recorded.</div>
      ) : (
        residents.filter((u: User) => (u.strikes || 0) > 0).map((u: User, i: number) => {
          const restricted = (u.strikes || 0) >= 3;
          return (
            <div key={u.id} className="rw nh">
              <span className="m">0{i + 1}</span>
              <span className="nm">{u.fullName}<small>{u.email}</small></span>
              <span className={`st ${restricted ? 's4' : 's0'}`}>
                <i></i>{restricted ? 'Restricted' : `Strikes ${u.strikes}/3`}
              </span>
              <span></span>
              <button className="ab" onClick={() => liftRestriction(u.id)}>
                <CheckCircle2 size={16} /> {restricted ? 'Lift restriction' : 'Clear strikes'}
              </button>
            </div>
          );
        })
      )}
    </div>
  );
}

function VerifyResidentDetail({ userId, users, currentUser, onBack, onVerifyUser }: any) {
  const u = users.find((x: User) => x.id === userId);
  const [c1, setC1] = useState(false);
  const [c2, setC2] = useState(false);
  const [c3, setC3] = useState(false);

  if (!u) return <div className="em">Resident not found.</div>;

  const ageCalc = (bDate: string) => {
    if (!bDate) return 0;
    const d = new Date(bDate);
    const n = new Date();
    let a = n.getFullYear() - d.getFullYear();
    if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--;
    return a;
  };

  return (
    <div style={{ paddingBottom: '40px' }}>
      <button className="bk m" onClick={onBack}><ArrowLeft size={18} /> Back</button>
      <div className="dg">
        <div>
          <div className="m" style={{ color: 'var(--mut)' }}>Resident</div>
          <h1 className="ref rv" style={{ fontSize: 'clamp(36px,6vw,80px)' }}>{u.fullName}</h1>
        </div>
        <div className="dl">
          <div><span className="m">Birth date</span><span>{u.birthDate || '—'} {u.birthDate ? `· ${ageCalc(u.birthDate)} yrs` : ''}</span></div>
          <div><span className="m">Address</span><span>{u.address || '—'}</span></div>
          <div><span className="m">Contact</span><span>{u.contactNumber || '—'}</span></div>
          <div><span className="m">Email</span><span>{u.email}</span></div>
          <div><span className="m">Registered</span><span>{(u.createdAt || '—').slice(0, 10)}</span></div>
          <div><span className="m">Status</span><span className={`st ${u.verified ? 's3' : 's0'}`}><i></i>{u.verified ? 'Verified' : 'Not verified'}</span></div>
        </div>
      </div>

      {u.verified ? (
        <p className="em">Verified by staff on {u.verifiedAt || 'record'}.</p>
      ) : (
        <>
          <div className="lb m">Ask for the resident’s valid ID, then confirm all three</div>
          <label className="cb"><input type="checkbox" className="vc" checked={c1} onChange={e => setC1(e.target.checked)} /><span>The photo on the ID matches the person in front of you.</span></label>
          <label className="cb"><input type="checkbox" className="vc" checked={c2} onChange={e => setC2(e.target.checked)} /><span>The name and birth date on the ID match the details above.</span></label>
          <label className="cb"><input type="checkbox" className="vc" checked={c3} onChange={e => setC3(e.target.checked)} /><span>The resident is listed in the barangay records.</span></label>
          <button className="bg" disabled={!c1 || !c2 || !c3} style={{ opacity: (!c1 || !c2 || !c3) ? 0.5 : 1 }} onClick={() => onVerifyUser(u.id)}>
            <span>Verify this resident</span><b>→</b>
          </button>
        </>
      )}
    </div>
  );
}

function DocumentTypesManager({ types, currentUser, showNewDocForm, setShowNewDocForm, onReloadData, setConfirmModal, showError, showSuccess, showWarning }: any) {
  const [docName, setDocName] = useState('');
  const [docDesc, setDocDesc] = useState('');
  const [docAvail, setDocAvail] = useState('Available');
  const [docTime, setDocTime] = useState('');
  const [docNameEmpty, setDocNameEmpty] = useState(false);

  const handleCreateType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) {
      setDocNameEmpty(true);
      showWarning('Please fill up all required fields.', 'Validation Warning');
      return;
    }
    setDocNameEmpty(false);
    try {
      await createDocumentTypeApi({
        documentName: docName,
        description: docDesc,
        isAvailable: docAvail === 'Available',
        processingTime: docTime || '3 days',
      });
      await onReloadData();
      setShowNewDocForm(false);
      setDocName(''); setDocDesc(''); setDocTime('');
      showSuccess('Document type created.', 'Created');
    } catch (err: any) {
      showError(err.message || 'Failed to create document type', 'Creation Failed');
    }
  };

  return (
    <div style={{ paddingBottom: '40px' }}>
      <h1 className="ti rv">Document<br /><em>types.</em></h1>
      <div className="fg rv" style={{ '--i': 2 } as any}>
        <button className="ab" onClick={() => setShowNewDocForm(!showNewDocForm)}>
          <FolderPlus size={16} /> {showNewDocForm ? 'Close form' : 'New document type'}
        </button>
      </div>

      {showNewDocForm && (
        <form onSubmit={handleCreateType} noValidate>
          <div className="gr">
            <div className="full" style={{ paddingBottom: '20px' }}>
              <label className="m lab">Document name <span style={{ color: 'var(--er)' }}>*</span></label>
              <input
                className="in"
                value={docName}
                onChange={e => { setDocName(e.target.value); if (docNameEmpty) setDocNameEmpty(false); }}
                maxLength={100}
                placeholder="Document name"
                style={docNameEmpty ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div className="full" style={{ paddingBottom: '20px' }}>
              <label className="m lab">Description (optional)</label>
              <input className="in" value={docDesc} onChange={e => setDocDesc(e.target.value)} maxLength={255} placeholder="Description" />
            </div>
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Availability</label>
              <select className="in" value={docAvail} onChange={e => setDocAvail(e.target.value)}>
                <option>Available</option>
                <option>Unavailable</option>
              </select>
            </div>
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Processing time</label>
              <input className="in" value={docTime} onChange={e => setDocTime(e.target.value)} maxLength={30} placeholder="Example: 3 days" />
            </div>
          </div>
          <button className="bg" type="submit"><span>Create document type</span><b>→</b></button>
        </form>
      )}

      {types.map((t: DocumentType, i: number) => (
        <div key={t.id} className="rw nh ty rv" style={{ '--i': i + 3 } as any}>
          <span className="m">0{i + 1}</span>
          <span className="nm">{t.documentName}<small>{t.description}</small></span>
          <span className="m">{t.processingTime ? t.processingTime : '—'}</span>
          <span className={`st ${t.isAvailable ? 's3' : 's0'}`}>
            <i></i>{t.isAvailable ? 'Available' : 'Unavailable'}
          </span>
          <span className="ac">
            <button className="ab" onClick={async () => {
              try {
                await updateDocumentTypeApi(t.id, { isAvailable: !t.isAvailable });
                await onReloadData();
                showSuccess(t.isAvailable ? 'Document disabled.' : 'Document enabled.', 'Status Updated');
              } catch (err: any) {
                showError(err.message || 'Failed to update document type', 'Update Failed');
              }
            }}>
              {t.isAvailable ? <><X size={16} /> Disable</> : <><Check size={16} /> Enable</>}
            </button>
            {currentUser.role === 'Admin' && (
              <button className="ab x" onClick={() => {
                setConfirmModal({
                  isOpen: true,
                  title: 'Delete document type',
                  message: `Are you sure you want to delete document type "${t.documentName}"?`,
                  confirmText: 'Delete document type',
                  isDestructive: true,
                  onConfirm: async () => {
                    try {
                      await deleteDocumentTypeApi(t.id);
                      await onReloadData();
                      showSuccess('Document type deleted.', 'Deleted');
                    } catch (err: any) {
                      showError(err.message || 'Failed to delete document type', 'Deletion Failed');
                    }
                  }
                });
              }}>
                <Trash2 size={16} /> Delete
              </button>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

function UsersManager({ users, currentUser, showNewUserForm, setShowNewUserForm, onReloadData, setConfirmModal, showError, showSuccess, showWarning }: any) {
  const [uName, setUName] = useState('');
  const [uContact, setUContact] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uRole, setURole] = useState<'Resident' | 'Staff' | 'Admin'>('Resident');
  const [uPass, setUPass] = useState('');
  const [uConfirmPass, setUConfirmPass] = useState('');
  const [uEmpty, setUEmpty] = useState<Record<string, boolean>>({});

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing: Record<string, boolean> = {};
    if (!uName.trim()) missing.uName = true;
    if (!uEmail.trim()) missing.uEmail = true;
    if (!uPass) missing.uPass = true;
    if (!uConfirmPass) missing.uConfirmPass = true;

    if (Object.keys(missing).length > 0) {
      setUEmpty(missing);
      showWarning('Please fill up all required fields.', 'Validation Warning');
      return;
    }
    setUEmpty({});

    if (uPass.length < 12 || uPass.length > 72) {
      showError('Password must be 12 to 72 characters.', 'Validation Error');
      return;
    }
    if (uPass !== uConfirmPass) {
      showError('Passwords do not match.', 'Validation Error');
      return;
    }
    try {
      await createUserApi({
        fullName: uName,
        email: uEmail,
        password: uPass,
        role: uRole,
        contactNumber: uContact,
        verified: true,
      });
      await onReloadData();
      setShowNewUserForm(false);
      setUName(''); setUContact(''); setUEmail(''); setUPass(''); setUConfirmPass('');
      showSuccess('User created successfully.', 'User Created');
    } catch (err: any) {
      showError(err.message || 'Failed to create user', 'Creation Failed');
    }
  };

  const handleRoleChange = async (uid: number, newRole: any) => {
    try {
      await updateUserApi(uid, { role: newRole });
      await onReloadData();
      showSuccess('User role updated.', 'Role Updated');
    } catch (err: any) {
      showError(err.message || 'Failed to update role', 'Update Failed');
    }
  };

  return (
    <div style={{ paddingBottom: '40px' }}>
      <h1 className="ti rv">Users<br /><em>&amp; roles.</em></h1>
      <div className="fg rv" style={{ '--i': 2 } as any}>
        <button className="ab" onClick={() => setShowNewUserForm(!showNewUserForm)}>
          <UserPlus size={16} /> {showNewUserForm ? 'Close form' : 'New user'}
        </button>
      </div>

      {showNewUserForm && (
        <form onSubmit={handleCreateUser} noValidate>
          <div className="gr">
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Full name <span style={{ color: 'var(--er)' }}>*</span></label>
              <input
                className="in"
                value={uName}
                onChange={e => { setUName(e.target.value); if (uEmpty.uName) setUEmpty(prev => ({ ...prev, uName: false })); }}
                maxLength={100}
                placeholder="Full name"
                style={uEmpty.uName ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div style={{ paddingBottom: '20px' }}><label className="m lab">Contact number (optional)</label><input className="in" value={uContact} onChange={e => setUContact(e.target.value)} maxLength={20} placeholder="Contact number" /></div>
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Email <span style={{ color: 'var(--er)' }}>*</span></label>
              <input
                className="in"
                type="email"
                value={uEmail}
                onChange={e => { setUEmail(e.target.value); if (uEmpty.uEmail) setUEmpty(prev => ({ ...prev, uEmail: false })); }}
                maxLength={150}
                placeholder="Email"
                style={uEmpty.uEmail ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Role</label>
              <select className="in" value={uRole} onChange={e => setURole(e.target.value as any)}>
                <option>Resident</option>
                <option>Staff</option>
                <option>Admin</option>
              </select>
            </div>
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Password (12–72 characters) <span style={{ color: 'var(--er)' }}>*</span></label>
              <input
                className="in"
                type="password"
                value={uPass}
                onChange={e => { setUPass(e.target.value); if (uEmpty.uPass) setUEmpty(prev => ({ ...prev, uPass: false })); }}
                maxLength={72}
                placeholder="Password"
                style={uEmpty.uPass ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
            <div style={{ paddingBottom: '20px' }}>
              <label className="m lab">Confirm password <span style={{ color: 'var(--er)' }}>*</span></label>
              <input
                className="in"
                type="password"
                value={uConfirmPass}
                onChange={e => { setUConfirmPass(e.target.value); if (uEmpty.uConfirmPass) setUEmpty(prev => ({ ...prev, uConfirmPass: false })); }}
                maxLength={72}
                placeholder="Re-enter password"
                style={uEmpty.uConfirmPass ? { borderColor: 'var(--er)' } : undefined}
              />
            </div>
          </div>
          <button className="bg" type="submit"><span>Create user</span><b>→</b></button>
        </form>
      )}

      {users.map((u: User, i: number) => {
        const isMe = u.id === currentUser.id;
        const key = 'u' + u.id;
        return (
          <div key={u.id} className="rw nh rv" style={{ '--i': i + 3 } as any}>
            <span className="m">0{i + 1}</span>
            <span className="nm">
              {u.fullName}
              <small>{u.email}{u.role === 'Resident' ? (u.verified ? ' · Verified' : ' · Not verified') : ''}</small>
            </span>
            <span className="m">{u.contactNumber || 'No number'}</span>
            <select value={u.role} disabled={isMe} onChange={e => handleRoleChange(u.id, e.target.value as any)}>
              <option>Resident</option>
              <option>Staff</option>
              <option>Admin</option>
            </select>
            {isMe ? (
              <span className="m">You</span>
            ) : (
              <button className="ab x" onClick={() => {
                setConfirmModal({
                  isOpen: true,
                  title: 'Delete user account',
                  message: `Are you sure you want to delete user "${u.fullName}" (${u.email})? All associated records will be removed.`,
                  confirmText: 'Delete user',
                  isDestructive: true,
                  onConfirm: async () => {
                    try {
                      await deleteUserApi(u.id);
                      await onReloadData();
                      showSuccess('User deleted.', 'Deleted');
                    } catch (err: any) {
                      showError(err.message || 'Failed to delete user', 'Deletion Failed');
                    }
                  }
                });
              }}>
                <Trash2 size={16} /> Delete
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

function SettingsScreen({ user, sz, setSz, tm, setTm, onUpdateUser, showWarning }: any) {
  const [fullName, setFullName] = useState(user.fullName);
  const [contactNumber, setContactNumber] = useState(user.contactNumber || '');
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState('');
  const [setEmpty, setSetEmpty] = useState<Record<string, boolean>>({});

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const missing: Record<string, boolean> = {};
    if (!fullName.trim()) missing.fullName = true;
    if (!email.trim()) missing.email = true;

    if (Object.keys(missing).length > 0) {
      setSetEmpty(missing);
      showWarning('Please fill up all required fields.', 'Validation Warning');
      return;
    }
    setSetEmpty({});

    onUpdateUser({
      ...user,
      fullName,
      contactNumber,
      email,
    });
  };

  return (
    <div style={{ paddingBottom: '40px', maxWidth: '800px' }}>
      <h1 className="ti rv">Settings,<br /><em>your way.</em></h1>

      <div className="lb m rv" style={{ '--i': 2 } as any}>Text size</div>
      <div className="fg rv" style={{ '--i': 3, maxWidth: '720px' } as any}>
        <div className="rg" style={{ marginBottom: 0 }}>
          {['Normal', 'Large', 'Extra large'].map((label, i) => (
            <button key={label} className={`m ${sz === i ? 'on' : ''}`} onClick={() => setSz(i)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="lb m rv" style={{ '--i': 4 } as any}>Appearance</div>
      <div className="fg rv" style={{ '--i': 5, maxWidth: '720px' } as any}>
        <div className="rg" style={{ marginBottom: 0 }}>
          {['Automatic', 'Light', 'Dark'].map((label, i) => (
            <button key={label} className={`m ${tm === i ? 'on' : ''}`} onClick={() => setTm(i)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="lb m rv" style={{ '--i': 6 } as any}>
        Your profile · {user.role}{user.role === 'Resident' ? (user.verified ? ' · Verified' : ' · Not verified') : ''}
      </div>

      <form onSubmit={handleSave} noValidate>
        <div className="gr">
          <div style={{ paddingBottom: '20px' }}>
            <label className="m lab">Full name <span style={{ color: 'var(--er)' }}>*</span></label>
            <input
              className="in"
              value={fullName}
              onChange={e => { setFullName(e.target.value); if (setEmpty.fullName) setSetEmpty(prev => ({ ...prev, fullName: false })); }}
              maxLength={100}
              style={setEmpty.fullName ? { borderColor: 'var(--er)' } : undefined}
            />
          </div>
          <div style={{ paddingBottom: '20px' }}><label className="m lab">Contact number</label><input className="in" value={contactNumber} onChange={e => setContactNumber(e.target.value)} maxLength={20} /></div>
          <div style={{ paddingBottom: '20px' }}>
            <label className="m lab">Email <span style={{ color: 'var(--er)' }}>*</span></label>
            <input
              className="in"
              type="email"
              value={email}
              onChange={e => { setEmail(e.target.value); if (setEmpty.email) setSetEmpty(prev => ({ ...prev, email: false })); }}
              maxLength={150}
              style={setEmpty.email ? { borderColor: 'var(--er)' } : undefined}
            />
          </div>
          <div style={{ paddingBottom: '20px' }}><label className="m lab">New password (optional, 12–72)</label><input className="in" type="password" value={password} onChange={e => setPassword(e.target.value)} maxLength={72} /></div>
          {user.birthDate && (
            <div className="full m" style={{ color: 'var(--mut)', paddingBottom: '20px' }}>
              Birth date {user.birthDate} · {user.address || ''} — these can only be changed by barangay staff.
            </div>
          )}
        </div>
        <button className="bg" type="submit"><span>Save changes</span><b>→</b></button>
      </form>
      <p className="em">Text size and appearance apply right away and are remembered on this device.</p>
    </div>
  );
}

function NotificationDrawer({ open, onClose, notifications, currentUser, onMarkAllRead, onNotificationClick }: any) {
  const l = notifications.filter((n: NotificationItem) => n.uid === currentUser.id);

  return (
    <>
      {open && <div style={{ position: 'fixed', inset: 0, zIndex: 15, background: 'rgba(0,0,0,0.3)' }} onClick={onClose} />}
      <aside className={`dr ${open ? 'o' : ''}`}>
        <div className="dh">
          <span className="nm">Notifications</span>
          <button className="m" onClick={onClose}>Close ×</button>
        </div>
        <div className="it">
          <button className="m" style={{ textDecoration: 'underline' }} onClick={onMarkAllRead}>Mark all as read</button>
        </div>
        {l.length === 0 ? (
          <div className="em m">No notifications.</div>
        ) : (
          l.map((n: NotificationItem) => (
            <button key={n.id} className="it" style={{ display: 'block', width: '100%', textAlign: 'left' }} onClick={() => onNotificationClick(n)}>
              <div className="m">
                {!n.read && <i className="nw"></i>}
                {n.ch} · {n.t}
              </div>
              <div>{n.m}</div>
            </button>
          ))
        )}
      </aside>
    </>
  );
}
