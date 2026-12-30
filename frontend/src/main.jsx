import './index.css';
import {createRoot} from 'react-dom/client';
import App  from './App';
const root = createRoot(document.getElementById("root"));
import {BrowserRouter} from 'react-router'

root.render(
    <BrowserRouter>
    <App/>
    </BrowserRouter>
)


