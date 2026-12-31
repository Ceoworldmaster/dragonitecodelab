try{var _t=localStorage.getItem('printpdf_ui_theme_v1');document.documentElement.dataset.theme=_t==='dark'?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}
try{var _f=JSON.parse(localStorage.getItem('examBuilder_fonts_v1')||'{}').css||{};for(var _k in _f)document.documentElement.style.setProperty(_k,_f[_k]);}catch(e){}
