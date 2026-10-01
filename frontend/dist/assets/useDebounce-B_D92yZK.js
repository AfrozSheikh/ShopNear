import{r as t}from"./vendor-LLKdo-Q5.js";const e=(e,r=500)=>{const[o,s]=t.useState(e);return t.useEffect(()=>{const t=setTimeout(()=>{s(e)},r);return()=>{clearTimeout(t)}},[e,r]),o};export{e as u};
