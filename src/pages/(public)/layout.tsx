import { Outlet } from 'react-router-dom';

const AuthLayout = () => {
  return (
    // The window never scrolls (index.css), so sign-in, password and meeting-join pages scroll
    // here on short screens. Self-service booking keeps its own full-screen scroller inside.
    <div className="h-full w-full overflow-y-auto overscroll-contain">
      <Outlet />
    </div>
  );
};

export default AuthLayout;
