import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const sql = neon(process.env.DATABASE_URL);

  try {
   
    if (req.method === 'GET') {
      const tables = await sql`
        SELECT id, block, number, wilaya, members, checked_in as "checkedIn"
        FROM tables
        ORDER BY block, number
      `;
      return res.status(200).json(tables);
    }

    if (req.method === 'POST') {
      const { id, block, number, wilaya, members, checkedIn } = req.body;
      
      await sql`
        INSERT INTO tables (id, block, number, wilaya, members, checked_in)
        VALUES (${id}, ${block}, ${number}, ${wilaya || ''}, ${JSON.stringify(members)}, ${checkedIn})
      `;
      
      return res.status(201).json({ success: true, message: 'Table created' });
    }

    if (req.method === 'PUT') {
      const { id, wilaya, members, checkedIn } = req.body;
      
      await sql`
        UPDATE tables
        SET wilaya = ${wilaya},
            members = ${JSON.stringify(members)},
            checked_in = ${checkedIn}
        WHERE id = ${id}
      `;
      
      return res.status(200).json({ success: true, message: 'Table updated' });
    }

    if (req.method === 'DELETE') {
      const { id } = req.query;
      
      await sql`
        DELETE FROM tables WHERE id = ${id}
      `;
      
      return res.status(200).json({ success: true, message: 'Table deleted' });
    }

    return res.status(405).json({ error: 'Method not allowed' });

  } catch (error) {
    console.error('Database error:', error);
    return res.status(500).json({ error: error.message });
  }
}