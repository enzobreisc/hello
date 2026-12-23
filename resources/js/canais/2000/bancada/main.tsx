import '../../../tema/fontes.css';
import './bancada.css';

import { createRoot } from 'react-dom/client';

import Bancada from './Bancada';

createRoot(document.getElementById('bancada')!).render(<Bancada />);
