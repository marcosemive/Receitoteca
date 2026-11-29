import express, { Request, Response } from 'express';
import morgan from 'morgan';
import router from '@/routes/index.js';
import { validarContentType } from '@/middlewares/contentType.js';
import { errorHandler } from '@/middlewares/errorHandler.js';

const app = express();

app.use(morgan('dev'));

app.use(express.json());

app.use(validarContentType);

app.use(express.static('public'));

app.use('/uploads', express.static('uploads'));

app.use('/api', router);

app.get('/', (req: Request, res: Response): void => {
  res.redirect('/paginainicial.html');
});

app.use((req: Request, res: Response): void => {
  res.status(404).json({ message: 'Content not found!' });
});

app.use(errorHandler);

export default app;