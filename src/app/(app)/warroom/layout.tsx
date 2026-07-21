import React from 'react'

export default function WarRoomLayout({children}: {
    children: React.ReactNode;
  }) {
  return (
    <div className='max-w-4xl m-auto'>{children}</div>
  )
}
