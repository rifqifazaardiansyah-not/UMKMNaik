import { supabaseAdmin } from './config/supabase.js';

// Try with generated_body
const testData = {
  business_id: '910f130e-8284-45fb-beef-cce62ce0bd6d',
  content_type: 'caption',
  platform: 'instagram',
  generated_body: 'Test caption body'
};

console.log('Attempting insert with generated_body...');
const { data: insertData, error: insertError } = await supabaseAdmin
  .from('ai_content_generations')
  .insert(testData)
  .select()
  .single();
  
if (insertError) {
  console.error('Insert error:', insertError);
} else {
  console.log('✅ Success! Available columns:', Object.keys(insertData));
  console.log('\nFull structure:', JSON.stringify(insertData, null, 2));
  
  // Clean up
  await supabaseAdmin
    .from('ai_content_generations')
    .delete()
    .eq('id', insertData.id);
  console.log('\nTest data cleaned up.');
}

process.exit(0);
