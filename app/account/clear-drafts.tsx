'use client';
import {useEffect} from 'react';
import {clearFormDrafts} from '../form-draft';
/** The application was saved on the server, so the temporary copy on this device is removed. */
export function ClearDrafts(){useEffect(()=>{clearFormDrafts();},[]);return null;}
