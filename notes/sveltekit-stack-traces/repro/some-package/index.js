export const GET = () => {
  throw new Error('from a package');
};

// As a database's driver does, once its socket answers
export const query = () => {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error('from a timer in a package')), 10);
  });
};
