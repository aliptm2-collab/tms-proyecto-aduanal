import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { url, email, password, endpoint } = await request.json()
    const target = endpoint || 'positions'
    
    const res = await fetch(url + '/' + target, {
      headers: {
        'Authorization': 'Basic ' + Buffer.from(email + ':' + password).toString('base64'),
        'Accept': 'application/json'
      }
    })
    
    if (!res.ok) {
      return NextResponse.json({ error: 'Traccar responded with ' + res.status }, { status: res.status })
    }
    
    const data = await res.json()
    return NextResponse.json(data)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
