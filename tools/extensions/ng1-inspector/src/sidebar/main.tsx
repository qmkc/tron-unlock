import { SidebarApp } from './SidebarApp';

import '../ui/styles/global.css';
import { render } from 'preact';

const root = document.getElementById('root')!;
render(<SidebarApp />, root);
