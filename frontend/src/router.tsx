import { createBrowserRouter, Link, Outlet } from 'react-router-dom';

function Layout() {
  return (
    <div
      style={{
        fontFamily: 'ui-sans-serif, system-ui, sans-serif',
        margin: '0 auto',
        maxWidth: 960,
        padding: '32px 20px 48px',
        lineHeight: 1.5,
      }}
    >
      <header style={{ marginBottom: 32 }}>
        <h1 style={{ margin: '0 0 12px' }}>Course Product</h1>
        <nav style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/courses">Courses</Link>
          <Link to="/auth">Auth</Link>
          <Link to="/learn/example-course/example-module">Learn</Link>
          <Link to="/admin">Admin</Link>
        </nav>
      </header>
      <Outlet />
    </div>
  );
}

function PlaceholderPage(props: { title: string; description: string }) {
  const { title, description } = props;

  return (
    <section>
      <h2 style={{ marginBottom: 8 }}>{title}</h2>
      <p style={{ marginTop: 0, color: '#444' }}>{description}</p>
    </section>
  );
}

function CoursesPage() {
  return (
    <PlaceholderPage
      title="Courses"
      description="Placeholder public catalog page. Replace this with your real listing UI."
    />
  );
}

function CourseDetailPage() {
  return (
    <PlaceholderPage
      title="Course Details"
      description="Placeholder course detail page with room for a Start demo CTA."
    />
  );
}

function AuthPage() {
  return (
    <PlaceholderPage
      title="Auth"
      description="Placeholder login and registration page."
    />
  );
}

function LearnPage() {
  return (
    <PlaceholderPage
      title="Learn"
      description="Placeholder learning page. This will eventually load a protected module."
    />
  );
}

function AdminPage() {
  return (
    <PlaceholderPage
      title="Admin"
      description="Placeholder admin panel shell for courses, modules, tasks, and access."
    />
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: <CoursesPage />,
      },
      {
        path: 'courses',
        element: <CoursesPage />,
      },
      {
        path: 'courses/:courseId',
        element: <CourseDetailPage />,
      },
      {
        path: 'auth',
        element: <AuthPage />,
      },
      {
        path: 'learn/:courseId/:moduleId',
        element: <LearnPage />,
      },
      {
        path: 'admin',
        element: <AdminPage />,
      },
    ],
  },
]);
