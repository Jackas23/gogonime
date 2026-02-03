import axios from 'axios'

async function test() {
  try {
    console.log('Testing API...')
    const response = await axios.get(
      'https://api.sansekai.my.id/api/dramabox/latest',
      { headers: { 'accept': '*/*' } }
    )
    console.log('Success! Data:', response.data.data ? `${response.data.data.length} books` : 'no data')
    if (response.data.data && response.data.data.length > 0) {
      console.log('First book:', response.data.data[0])
    }
  } catch (err) {
    console.error('Error:', err.message)
    if (err.response) {
      console.error('Status:', err.response.status)
      console.error('Data:', err.response.data)
    }
  }
}

test()
