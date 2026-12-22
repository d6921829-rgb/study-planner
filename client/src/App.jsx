import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, BookOpen, CalendarDays,
  ChartNoAxesCombined, Bell, Plus, Trash2,
  CheckCircle2, Clock, BookMarked, Menu, X,
  RefreshCw, LogOut, Pencil, ChevronLeft,
  ChevronRight, TrendingUp, AlertCircle
} from "lucide-react";

import { api } from "./api";
import Auth from "./Auth";
import "./App.css";

const todayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const dateKey = (value) => {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const emptyForm = {
  subject: "",
  topic: "",
  studyDate: todayString(),
  duration: 1,
  reminderTime: "10:00 AM",
  status: "Pending"
};

// Convert date and reminder time into a local JavaScript Date
const getReminderDate = (session) => {
  const date = dateKey(session.studyDate);
  const time = String(session.reminderTime || "").trim();

  const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);

  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3]?.toUpperCase();

  if (minutes > 59 || hours > 23) return null;

  if (period) {
    if (hours < 1 || hours > 12) return null;

    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
  }

  const [year, month, day] = date.split("-").map(Number);

  const reminderDate = new Date(
    year,
    month - 1,
    day,
    hours,
    minutes,
    0,
    0
  );

  return Number.isNaN(reminderDate.getTime())
    ? null
    : reminderDate;
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    !!localStorage.getItem("studyUserId") &&
    !!localStorage.getItem("studyToken")
  );

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activePage, setActivePage] = useState("Dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(emptyForm);

  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(todayString());

  const [filter, setFilter] = useState("All");

  // Browser notification permission
  const [notificationPermission, setNotificationPermission] =
    useState(() =>
      "Notification" in window
        ? Notification.permission
        : "unsupported"
    );

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Study Sessions", icon: BookOpen },
    { name: "Calendar", icon: CalendarDays },
    { name: "Progress", icon: ChartNoAxesCombined },
    { name: "Reminders", icon: Bell }
  ];

  // Authentication
  const handleLogin = (user) => {
    const id = user.id || user._id;

    if (!id || !localStorage.getItem("studyToken")) {
      setError("Login token or user ID is missing.");
      return;
    }

    localStorage.setItem("studyUserId", id);
    setIsAuthenticated(true);
    setActivePage("Dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("studyUserId");
    localStorage.removeItem("studyUser");
    localStorage.removeItem("studyToken");

    setIsAuthenticated(false);
    setSessions([]);
    setActivePage("Dashboard");
    setError("");
    setSuccess("");
  };

  // Fetch sessions
  const loadSessions = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await api.getSessions();
      setSessions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load study sessions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadSessions();
    }
  }, [isAuthenticated]);

  // Enable browser notifications
  const enableNotifications = async () => {
    if (!("Notification" in window)) {
      setError("Your browser does not support notifications.");
      return;
    }

    try {
      const permission = await Notification.requestPermission();

      setNotificationPermission(permission);

      if (permission === "granted") {
        setSuccess("Browser notifications enabled successfully!");

        new Notification("StudySpace Notifications Enabled", {
          body: "You will receive study reminders when they are due."
        });
      } else {
        setError("Please allow notifications in your browser settings.");
      }
    } catch (err) {
      setError("Unable to enable notifications.");
    }
  };

  // Check reminders automatically
  useEffect(() => {
    if (
      !isAuthenticated ||
      notificationPermission !== "granted"
    ) {
      return;
    }

    const checkReminders = () => {
      const now = new Date();

      sessions.forEach((session) => {
        if (session.status !== "Pending") return;

        const reminderDate = getReminderDate(session);
        if (!reminderDate) return;

        const userId = localStorage.getItem("studyUserId");
        const notificationKey =
          `studyReminder_${userId}_${session._id}_${reminderDate.getTime()}`;

        if (localStorage.getItem(notificationKey)) return;

        // Notify when the scheduled reminder time has arrived.
        // This also catches reminders missed while the page was inactive.
        if (now.getTime() >= reminderDate.getTime()) {
          const isOverdue = dateKey(session.studyDate) < todayString();

          try {
            new Notification(
              isOverdue
                ? "⚠️ Overdue Study Reminder"
                : "📚 Study Reminder!",
              {
                body: isOverdue
                  ? `${session.subject} - ${session.topic} is overdue. Please complete your study session.`
                  : `${session.subject} - ${session.topic}. Your study session is due now!`,
                tag: notificationKey
              }
            );

            localStorage.setItem(notificationKey, "sent");
          } catch (err) {
            console.error("Notification error:", err);
          }
        }
      });
    };

    checkReminders();

    const interval = setInterval(checkReminders, 10000);

    return () => clearInterval(interval);
  }, [sessions, isAuthenticated, notificationPermission]);

  // Date calculations
  const today = todayString();

  const completed = sessions.filter(
    (s) => s.status === "Completed"
  ).length;

  const pending = sessions.filter(
    (s) => s.status === "Pending"
  ).length;

  const totalHours = sessions.reduce(
    (sum, s) => sum + Number(s.duration || 0), 0
  );

  const completionRate = sessions.length
    ? Math.round((completed / sessions.length) * 100)
    : 0;

  const todaySessions = sessions.filter(
    (s) => dateKey(s.studyDate) === today
  );

  const upcoming = [...sessions]
    .filter((s) => dateKey(s.studyDate) >= today && s.status === "Pending")
    .sort((a, b) => new Date(a.studyDate) - new Date(b.studyDate));

  const overdue = sessions.filter(
    (s) => dateKey(s.studyDate) < today && s.status === "Pending"
  );

  // Open add form
  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError("");
  };

  // Open edit form
  const openEditForm = (session) => {
    setEditingId(session._id);

    setForm({
      subject: session.subject || "",
      topic: session.topic || "",
      studyDate: dateKey(session.studyDate),
      duration: session.duration || 1,
      reminderTime: session.reminderTime || "10:00 AM",
      status: session.status || "Pending"
    });

    setShowForm(true);
    setError("");
  };

  // Save session
  const saveSession = async (e) => {
    e.preventDefault();

    try {
      setError("");

      const data = {
        ...form,
        duration: Number(form.duration)
      };

      if (editingId) {
        await api.updateSession(editingId, data);
        setSuccess("Study session updated successfully!");
      } else {
        await api.addSession(data);
        setSuccess("Study session added successfully!");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadSessions();
    } catch (err) {
      setError(err.message || "Unable to save session.");
    }
  };

  // Delete session
  const deleteSession = async (id) => {
    if (!window.confirm("Are you sure you want to delete this session?")) {
      return;
    }

    try {
      await api.deleteSession(id);
      setSuccess("Study session deleted successfully!");
      await loadSessions();
    } catch (err) {
      setError(err.message);
    }
  };

  // Toggle completion
  const toggleComplete = async (session) => {
    try {
      await api.updateSession(session._id, {
        status: session.status === "Completed"
          ? "Pending"
          : "Completed"
      });

      setSuccess("Study status updated!");
      await loadSessions();
    } catch (err) {
      setError(err.message);
    }
  };

  // Subject-wise progress
  const subjectStats = useMemo(() => {
    const groups = {};

    sessions.forEach((s) => {
      if (!groups[s.subject]) {
        groups[s.subject] = {
          total: 0,
          completed: 0,
          hours: 0
        };
      }

      groups[s.subject].total++;
      groups[s.subject].hours += Number(s.duration || 0);

      if (s.status === "Completed") {
        groups[s.subject].completed++;
      }
    });

    return Object.entries(groups).map(([subject, stats]) => ({
      subject,
      ...stats,
      percentage: Math.round(
        (stats.completed / stats.total) * 100
      )
    }));
  }, [sessions]);

  // Weekly study hours
  const weeklyStats = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - index));

      const key = dateKey(d);

      const hours = sessions
        .filter((s) => dateKey(s.studyDate) === key)
        .reduce((sum, s) => sum + Number(s.duration || 0), 0);

      return {
        label: d.toLocaleDateString("en-US", { weekday: "short" }),
        hours
      };
    });
  }, [sessions]);

  // Calendar calculations
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
  ];

  const sessionsForDate = (date) =>
    sessions.filter((s) => dateKey(s.studyDate) === date);

  const selectedSessions = sessionsForDate(selectedDate);

  const filteredSessions = sessions.filter((s) => {
    if (filter === "All") return true;
    return s.status === filter;
  });

  const navigateMonth = (amount) => {
    setCalendarDate(new Date(year, month + amount, 1));
  };

  const goToPage = (page) => {
    setActivePage(page);
    setMenuOpen(false);
    setError("");
    setSuccess("");
  };

  if (!isAuthenticated) {
    return <Auth onLogin={handleLogin} />;
  }
    return (
    <div className="app-layout">

      {/* SIDEBAR */}
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>

        <div className="brand">
          <div className="brand-icon"><BookOpen /></div>
          <div>
            <h2>StudySpace</h2>
            <span>SMART STUDY PLANNER</span>
          </div>
          <button className="close-menu" onClick={() => setMenuOpen(false)}>
            <X />
          </button>
        </div>

        <p className="nav-label">MENU</p>

        {navigation.map((item) => (
          <button
            key={item.name}
            className={`nav-item ${activePage === item.name ? "active" : ""}`}
            onClick={() => goToPage(item.name)}
          >
            <item.icon size={19} />
            {item.name}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="quote-card">
            <span>✦ Daily motivation</span>
            <p>"Small steps every day lead to big achievements."</p>
          </div>
          <p className="sidebar-footer">Made with ♥ for your success</p>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        <header className="topbar">
          <button className="menu-button" onClick={() => setMenuOpen(true)}>
            <Menu />
          </button>

          <div>
            <h2>{activePage}</h2>
            <p>Your learning journey starts here ✨</p>
          </div>

          <button className="profile" onClick={handleLogout}>
            <span>👩🏻‍🎓</span>
            <div>
              <strong>Logout</strong>
              <small>Sign out of account</small>
            </div>
            <LogOut size={17} />
          </button>
        </header>

        {error && (
          <div className="error-message">
            {error}
            <button onClick={() => setError("")}>×</button>
          </div>
        )}

        {success && (
          <div style={styles.success}>
            {success}
            <button onClick={() => setSuccess("")}>×</button>
          </div>
        )}

        {loading && (
          <p style={styles.info}>Loading your study data...</p>
        )}

        {/* ================= DASHBOARD ================= */}
        {activePage === "Dashboard" && (
          <>
            <section className="welcome-section">
              <div>
                <span className="welcome-tag">YOUR PERSONAL STUDY SPACE</span>
                <h1>Welcome back, Learner! 🌷</h1>
                <p>Stay focused, stay consistent, and make today count.</p>
              </div>
              <button className="primary-button" onClick={openAddForm}>
                <Plus size={18} /> Add Study Session
              </button>
            </section>

            <section className="stats-grid">
              <StatCard icon={<BookMarked />} label="Total Sessions" value={sessions.length} color="purple" />
              <StatCard icon={<CheckCircle2 />} label="Completed" value={completed} color="green" />
              <StatCard icon={<Clock />} label="Pending" value={pending} color="orange" />
              <StatCard icon={<ChartNoAxesCombined />} label="Study Hours" value={`${totalHours}h`} color="pink" />
            </section>

            <div className="overview-grid">
              <section className="content-card">
                <div className="section-heading">
                  <div>
                    <h3>Today's Overview</h3>
                    <p>Your daily study activity</p>
                  </div>
                  <CalendarDays />
                </div>
                <div className="today-box">
                  <strong>{todaySessions.length}</strong>
                  <span>Sessions scheduled today</span>
                </div>
                <div className="today-box">
                  <strong>{totalHours} hrs</strong>
                  <span>Total planned study hours</span>
                </div>
              </section>

              <section className="content-card">
                <div className="section-heading">
                  <div>
                    <h3>Study Progress</h3>
                    <p>Your completion overview</p>
                  </div>
                  <TrendingUp />
                </div>
                <div className="progress-number">{completionRate}%</div>
                <ProgressBar percentage={completionRate} />
                <p className="muted">
                  {completed} completed out of {sessions.length} sessions
                </p>
              </section>
            </div>

            <section className="content-card">
              <SectionHeading
                title="Upcoming Study Sessions"
                subtitle="Your next learning goals"
                action={
                  <button className="refresh-button" onClick={loadSessions}>
                    <RefreshCw size={16} /> Refresh
                  </button>
                }
              />

              <SessionList
                sessions={upcoming.slice(0, 5)}
                onEdit={openEditForm}
                onDelete={deleteSession}
                onComplete={toggleComplete}
              />

              <button
                style={styles.linkButton}
                onClick={() => goToPage("Study Sessions")}
              >
                View all study sessions →
              </button>
            </section>
          </>
        )}

        {/* ================= STUDY SESSIONS ================= */}
        {activePage === "Study Sessions" && (
          <>
            <PageIntro
              title="Manage Your Study Sessions"
              subtitle="Create, organize, update and complete your learning tasks."
              onAdd={openAddForm}
            />

            <section className="stats-grid">
              <StatCard icon={<BookOpen />} label="All Sessions" value={sessions.length} color="purple" />
              <StatCard icon={<CheckCircle2 />} label="Completed" value={completed} color="green" />
              <StatCard icon={<Clock />} label="Pending" value={pending} color="orange" />
            </section>

            <section className="content-card">
              <SectionHeading
                title="All Study Sessions"
                subtitle="Manage every subject and topic"
                action={
                  <select
                    style={styles.filter}
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option>All</option>
                    <option>Pending</option>
                    <option>Completed</option>
                  </select>
                }
              />

              <SessionList
                sessions={[...filteredSessions].sort(
                  (a, b) => new Date(a.studyDate) - new Date(b.studyDate)
                )}
                onEdit={openEditForm}
                onDelete={deleteSession}
                onComplete={toggleComplete}
              />
            </section>
          </>
        )}

        {/* ================= CALENDAR ================= */}
        {activePage === "Calendar" && (
          <>
            <PageIntro
              title="Study Calendar"
              subtitle="View your study timetable month by month."
              onAdd={openAddForm}
            />

            <section className="content-card">
              <div style={styles.calendarHeader}>
                <button style={styles.iconButton} onClick={() => navigateMonth(-1)}>
                  <ChevronLeft />
                </button>

                <h2 style={styles.monthTitle}>
                  {calendarDate.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric"
                  })}
                </h2>

                <button style={styles.iconButton} onClick={() => navigateMonth(1)}>
                  <ChevronRight />
                </button>
              </div>

              <div style={styles.calendarGrid}>
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <div key={day} style={styles.dayHeading}>{day}</div>
                ))}

                {calendarCells.map((day, index) => {
                  if (!day) {
                    return <div key={`empty-${index}`} />;
                  }

                  const key = dateKey(new Date(year, month, day));
                  const daySessions = sessionsForDate(key);
                  const isToday = key === today;
                  const isSelected = key === selectedDate;

                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedDate(key)}
                      style={{
                        ...styles.calendarDay,
                        ...(isToday ? styles.todayCell : {}),
                        ...(isSelected ? styles.selectedCell : {})
                      }}
                    >
                      <strong>{day}</strong>
                      {daySessions.length > 0 && (
                        <span style={styles.eventDot}>
                          {daySessions.length} session{daySessions.length > 1 ? "s" : ""}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="content-card">
              <SectionHeading
                title={`Sessions on ${new Date(`${selectedDate}T00:00:00`).toLocaleDateString()}`}
                subtitle="Select another date in the calendar to view its sessions"
              />

              <SessionList
                sessions={selectedSessions}
                onEdit={openEditForm}
                onDelete={deleteSession}
                onComplete={toggleComplete}
              />
            </section>
          </>
        )}

        {/* ================= PROGRESS ================= */}
        {activePage === "Progress" && (
          <>
            <PageIntro
              title="Your Learning Progress"
              subtitle="Understand your study habits and achievements."
            />

            <section className="stats-grid">
              <StatCard icon={<BookMarked />} label="Total Sessions" value={sessions.length} color="purple" />
              <StatCard icon={<CheckCircle2 />} label="Completion Rate" value={`${completionRate}%`} color="green" />
              <StatCard icon={<Clock />} label="Study Hours" value={`${totalHours}h`} color="orange" />
              <StatCard icon={<TrendingUp />} label="Subjects" value={subjectStats.length} color="pink" />
            </section>

            <section className="content-card">
              <SectionHeading
                title="Overall Completion"
                subtitle="Percentage of study sessions completed"
              />
              <h1 style={styles.bigPercentage}>{completionRate}%</h1>
              <ProgressBar percentage={completionRate} />
              <p className="muted">
                {completed} completed · {pending} pending · {sessions.length} total
              </p>
            </section>

            <section className="content-card">
              <SectionHeading
                title="Subject-wise Progress"
                subtitle="Track your completion for each subject"
              />

              {subjectStats.length === 0 ? (
                <EmptyState message="Add study sessions to see subject-wise progress." />
              ) : (
                subjectStats.map((item) => (
                  <div key={item.subject} style={styles.subjectRow}>
                    <div style={styles.subjectTop}>
                      <strong>{item.subject}</strong>
                      <span>{item.percentage}%</span>
                    </div>
                    <ProgressBar percentage={item.percentage} />
                    <p style={styles.smallText}>
                      {item.completed}/{item.total} completed · {item.hours} study hours
                    </p>
                  </div>
                ))
              )}
            </section>

            <section className="content-card">
              <SectionHeading
                title="Last 7 Days Study Hours"
                subtitle="Hours scheduled on each day"
              />

              <div style={styles.chart}>
                {weeklyStats.map((day) => {
                  const max = Math.max(
                    ...weeklyStats.map((d) => d.hours),
                    1
                  );

                  return (
                    <div key={day.label} style={styles.chartColumn}>
                      <strong>{day.hours}h</strong>
                      <div style={styles.barBackground}>
                        <div
                          style={{
                            ...styles.bar,
                            height: `${(day.hours / max) * 100}%`
                          }}
                        />
                      </div>
                      <span>{day.label}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
                {/* ================= REMINDERS ================= */}
        {activePage === "Reminders" && (
          <>
            <PageIntro
              title="Study Reminders"
              subtitle="Stay on track with your planned study schedule."
              onAdd={openAddForm}
            />

            {/* Browser notification settings */}
            <section className="content-card">
              <div className="section-heading">
                <div>
                  <h3>Browser Notifications</h3>
                  <p>Get notified when your study reminder is due.</p>
                </div>
                <Bell size={24} />
              </div>

              <p style={styles.smallText}>
                Notification status: <strong>{notificationPermission}</strong>
              </p>

              {notificationPermission === "granted" ? (
                <button className="primary-button" disabled>
                  <CheckCircle2 size={18} />
                  Notifications Enabled
                </button>
              ) : (
                <button
                  className="primary-button"
                  onClick={enableNotifications}
                  disabled={notificationPermission === "unsupported"}
                >
                  <Bell size={18} />
                  Enable Notifications
                </button>
              )}

              {notificationPermission === "denied" && (
                <p style={styles.notificationHelp}>
                  Notifications are blocked. Open Chrome site settings,
                  allow notifications for localhost, and refresh this page.
                </p>
              )}

              <p style={styles.smallText}>
                Keep your application open in a browser tab to receive
                automatic reminders.
              </p>
            </section>

            {/* Reminder statistics */}
            <section className="stats-grid">
              <StatCard
                icon={<Bell />}
                label="Upcoming"
                value={upcoming.length}
                color="purple"
              />

              <StatCard
                icon={<AlertCircle />}
                label="Overdue"
                value={overdue.length}
                color="orange"
              />

              <StatCard
                icon={<CheckCircle2 />}
                label="Completed"
                value={completed}
                color="green"
              />
            </section>

            {/* Overdue sessions */}
            <section className="content-card">
              <SectionHeading
                title="⚠️ Overdue Study Sessions"
                subtitle="Pending sessions with dates before today"
              />

              {overdue.length === 0 ? (
                <EmptyState message="Great! You have no overdue study sessions." />
              ) : (
                <SessionList
                  sessions={overdue}
                  onEdit={openEditForm}
                  onDelete={deleteSession}
                  onComplete={toggleComplete}
                />
              )}
            </section>

            {/* Upcoming reminders */}
            <section className="content-card">
              <SectionHeading
                title="Upcoming Reminders"
                subtitle="Your pending study sessions"
              />

              {upcoming.length === 0 ? (
                <EmptyState message="You have no upcoming study reminders." />
              ) : (
                upcoming.map((session) => (
                  <div key={session._id} style={styles.reminderRow}>
                    <div style={styles.reminderIcon}>
                      <Bell size={20} />
                    </div>

                    <div style={{ flex: 1 }}>
                      <strong>{session.subject}</strong>
                      <p style={styles.smallText}>{session.topic}</p>
                      <p style={styles.smallText}>
                        📅 {new Date(session.studyDate).toLocaleDateString()}
                        {" · "}⏰ {session.reminderTime}
                      </p>
                    </div>

                    <button
                      style={styles.smallAction}
                      onClick={() => openEditForm(session)}
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                ))
              )}
            </section>
          </>
        )}

        <footer className="main-footer">
          Believe in yourself. Every page you study brings you closer to your dreams. 💜
        </footer>

      </main>

      {/* ADD / EDIT MODAL */}
      {showForm && (
        <div className="modal-backdrop">
          <form className="session-form" onSubmit={saveSession}>
            <div className="form-heading">
              <div>
                <h2>{editingId ? "Edit Study Session" : "New Study Session"}</h2>
                <p>Plan your next learning goal.</p>
              </div>

              <button type="button" onClick={() => setShowForm(false)}>
                <X />
              </button>
            </div>

            <label>Subject</label>
            <input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="e.g. Artificial Intelligence"
              required
            />

            <label>Topic</label>
            <input
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              placeholder="e.g. Deep Learning"
              required
            />

            <div className="form-row">
              <div>
                <label>Study Date</label>
                <input
                  type="date"
                  value={form.studyDate}
                  onChange={(e) => setForm({ ...form, studyDate: e.target.value })}
                  required
                />
              </div>

              <div>
                <label>Duration (hours)</label>
                <input
                  type="number"
                  min="1"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  required
                />
              </div>
            </div>

            <label>Reminder Time</label>
            <input
              value={form.reminderTime}
              onChange={(e) => setForm({ ...form, reminderTime: e.target.value })}
              placeholder="10:00 AM"
              required
            />

            <small style={styles.smallText}>
              Enter time in 12-hour format, for example 10:00 AM or 02:30 PM.
            </small>

            <label>Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option>Pending</option>
              <option>Completed</option>
            </select>

            <button className="primary-button submit-button" type="submit">
              {editingId ? <Pencil size={18} /> : <Plus size={18} />}
              {editingId ? "Update Session" : "Save Study Session"}
            </button>
          </form>
        </div>
      )}

    </div>
  );
}

// Reusable statistic card
function StatCard({ icon, label, value, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div>
        <p>{label}</p>
        <h2>{value}</h2>
      </div>
    </div>
  );
}

// Page introduction
function PageIntro({ title, subtitle, onAdd }) {
  return (
    <section className="welcome-section">
      <div>
        <span className="welcome-tag">SMART STUDY PLANNER</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      {onAdd && (
        <button className="primary-button" onClick={onAdd}>
          <Plus size={18} /> Add Session
        </button>
      )}
    </section>
  );
}

// Section heading
function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="section-heading">
      <div>
        <h3>{title}</h3>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

// Progress bar
function ProgressBar({ percentage }) {
  return (
    <div style={styles.progressTrack}>
      <div
        style={{
          ...styles.progressFill,
          width: `${Math.max(0, Math.min(100, percentage))}%`
        }}
      />
    </div>
  );
}

// Empty state
function EmptyState({ message }) {
  return (
    <div className="empty-state">
      <BookOpen size={35} />
      <p>{message}</p>
    </div>
  );
}

// Reusable study session list
function SessionList({ sessions, onEdit, onDelete, onComplete }) {
  if (!sessions.length) {
    return <EmptyState message="No study sessions found." />;
  }

  return (
    <div className="session-list">
      {sessions.map((session) => (
        <div className="session-row" key={session._id}>
          <div className="session-icon"><BookOpen /></div>

          <div className="session-details">
            <h4>{session.subject}</h4>
            <p>{session.topic}</p>
            <small>
              📅 {new Date(session.studyDate).toLocaleDateString()}
              {" · "}⏰ {session.reminderTime}
              {" · "}{session.duration} hours
            </small>
          </div>

          <span className={`status ${session.status === "Completed" ? "done" : "waiting"}`}>
            {session.status}
          </span>

          <button
            className="complete-button"
            title="Change completion status"
            onClick={() => onComplete(session)}
          >
            <CheckCircle2 />
          </button>

          <button
            style={styles.editButton}
            title="Edit session"
            onClick={() => onEdit(session)}
          >
            <Pencil size={17} />
          </button>

          <button
            className="delete-button"
            title="Delete session"
            onClick={() => onDelete(session._id)}
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </div>
  );
}

const styles = {
  success: {
    padding: "12px 16px",
    marginBottom: "16px",
    background: "#e8f8ed",
    color: "#287b43",
    borderRadius: "10px",
    display: "flex",
    justifyContent: "space-between"
  },

  info: {
    color: "#8053b5",
    padding: "10px"
  },

  linkButton: {
    border: "none",
    background: "transparent",
    color: "#8053b5",
    fontWeight: "bold",
    padding: "14px 0",
    cursor: "pointer"
  },

  filter: {
    padding: "9px 13px",
    borderRadius: "8px",
    border: "1px solid #e4d9ed",
    background: "#fff"
  },

  calendarHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "22px"
  },

  monthTitle: {
    color: "#513c6b",
    fontSize: "21px",
    margin: 0
  },

  iconButton: {
    border: "1px solid #e8def0",
    borderRadius: "9px",
    background: "#faf7ff",
    color: "#8053b5",
    padding: "8px",
    cursor: "pointer"
  },

  calendarGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
    gap: "7px"
  },

  dayHeading: {
    textAlign: "center",
    fontWeight: "bold",
    color: "#8a789d",
    padding: "10px 0",
    fontSize: "13px"
  },

  calendarDay: {
    minHeight: "76px",
    padding: "8px 4px",
    border: "1px solid #eee7f4",
    background: "#fff",
    color: "#544269",
    borderRadius: "9px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "7px",
    cursor: "pointer"
  },

  todayCell: {
    border: "2px solid #a77bd3",
    background: "#faf5ff"
  },

  selectedCell: {
    background: "#eee2ff",
    border: "2px solid #8053b5"
  },

  eventDot: {
    fontSize: "10px",
    color: "#8053b5",
    textAlign: "center"
  },

  bigPercentage: {
    fontSize: "38px",
    color: "#8053b5",
    margin: "20px 0"
  },

  progressTrack: {
    width: "100%",
    height: "12px",
    background: "#eee8f4",
    borderRadius: "20px",
    overflow: "hidden",
    margin: "12px 0"
  },

  progressFill: {
    height: "100%",
    background: "linear-gradient(90deg, #a77bd3, #8053b5)",
    borderRadius: "20px",
    transition: "width 0.4s"
  },

  subjectRow: {
    margin: "20px 0"
  },

  subjectTop: {
    display: "flex",
    justifyContent: "space-between",
    color: "#57436c"
  },

  smallText: {
    color: "#93879f",
    fontSize: "12px",
    margin: "6px 0"
  },

  notificationHelp: {
    color: "#b45309",
    fontSize: "13px",
    marginTop: "10px"
  },

  chart: {
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "space-around",
    gap: "10px",
    height: "210px",
    paddingTop: "15px"
  },

  chartColumn: {
    flex: 1,
    height: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "8px",
    fontSize: "12px",
    color: "#806a96"
  },

  barBackground: {
    height: "140px",
    width: "65%",
    background: "#f0eaf7",
    borderRadius: "8px",
    display: "flex",
    alignItems: "flex-end",
    overflow: "hidden"
  },

  bar: {
    width: "100%",
    background: "linear-gradient(180deg, #bd9be0, #8053b5)",
    borderRadius: "8px"
  },

  reminderRow: {
    display: "flex",
    alignItems: "center",
    gap: "13px",
    padding: "15px 0",
    borderBottom: "1px solid #eee8f3"
  },

  reminderIcon: {
    width: "42px",
    height: "42px",
    borderRadius: "12px",
    background: "#f0e6fc",
    color: "#8053b5",
    display: "flex",
    alignItems: "center",
    justifyContent: "center"
  },

  smallAction: {
    border: "none",
    background: "#f1e8fb",
    color: "#8053b5",
    padding: "9px",
    borderRadius: "8px",
    cursor: "pointer"
  },

  editButton: {
    border: "none",
    background: "#f1e8fb",
    color: "#8053b5",
    padding: "8px",
    borderRadius: "8px",
    cursor: "pointer"
  }
};

export default App;