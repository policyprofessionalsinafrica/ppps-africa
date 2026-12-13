'use client'
import {useRouter} from 'next/navigation'
import {useEffect} from 'react'

export default function DeskUpdates(){
 const router=useRouter()
 useEffect(()=>{
  const target=document.getElementById(location.hash.slice(1))
  if(target instanceof HTMLDetailsElement)target.open=true
  const timer=setInterval(()=>{
   if(!document.hidden&&!document.querySelector('.jj details[open], .jj form:focus-within'))router.refresh()
  },60000)
  return ()=>clearInterval(timer)
 },[router])
 return null
}
