import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';

//AUTH PAGES
import Login from '@/pages/auth/Login';
import SignUp from '@/pages/auth/SignUp';
import ForgotPassword from '@/pages/auth/ForgotPassword';
import ProtectedRoute from './router/ProtectedRoute';

//MAIN PAGES
import HomeLayout from '@/layout/HomeLayout';
import Records from '@/pages/records/Records';
import Analytics from './pages/analytics/Analytics';
import Wallet from '@/pages/wallet/Wallet';
import More from '@/pages/more/More'

//404 PAGE
import Page404 from '@/pages/Page404';

//ADD RECORDS
import CategorySelection from './pages/add_item/CategorySelection';
import AddItemForm from './pages/add_item/AddItemForm';
import AccountList from './pages/wallet/walletCompents/AccountList';

//WALLET SUB PAGES
import ViewWalletModal from './pages/wallet/walletModals/ViewWalletModal';
import AddNewWalletModal from '@/pages/wallet/walletCompents/AddNewWalletModal';

//MODAL PAGES
import ModalViewItem from './components/modal/ModalViewItem';

//UNUSED ROUTES, RESERVE FOR FUTURE FEATURES
import SocialAccounts from './pages/wallet/SocialAccounts';
// import Settings from '@/pages/Settings/Settings';
import Bills from '@/pages/bills/Bills';


function AppRoutes() {
  const location = useLocation();
  const state = location.state as { backgroundLocation?: Location };
  
  return (
    <>
      {/* Main routes */}
      <Routes location={state?.backgroundLocation || location}>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Protected Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute children={<HomeLayout />}/>
          }
        >
          <Route index element={<Navigate to="/records" replace />} />
          <Route path="/records" element={<Records />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="wallet" element={<Wallet />} />
          <Route path="more" element={<More />} />
          <Route path="accounts/socials" element={<SocialAccounts />} />
          <Route path="bills" element={<Bills />} />
        </Route>

        {/* Fallback if modal route is visited directly */}
        <Route path="add/category" element={ <ProtectedRoute children={<CategorySelection/>}/> }/>
        <Route path="add/form/:category" element={ <ProtectedRoute children={<AddItemForm/>}/> }/>

        {/* Catch-all 404 */}
        <Route path="*" element={<Page404 />} />
      </Routes>

      {/* Modal routes (overlays on top) */}
      {state?.backgroundLocation && (
        <Routes>
          <Route path="/wallet/AddNewWallet" element={<ProtectedRoute children={<AddNewWalletModal/>}/> }/>
          <Route path="/account list" element={<ProtectedRoute children={<AccountList/>}/> }/>
          <Route path="/record/:id" element={<ProtectedRoute children={<ModalViewItem/>}/> }/>
          <Route path="/wallet/:code" element={<ProtectedRoute children={<ViewWalletModal/>}/> }/>
        </Routes>
      )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
